/* eslint-disable no-undef */

// Tests for `.github/scripts/report-component-test-failures.js`, the step that
// keeps one component-test comment per PR.
//
// The script reads its environment on load, runs straight away and always
// exits 0, so each case runs it in a child process. `https.request` is
// replaced there by a fake GitHub API that records every call.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const REPORTER = path.resolve(
    __dirname,
    '.github',
    'scripts',
    'report-component-test-failures.js'
);
const MARKER = '<!-- component-test-report -->';
const TESTED = 'aaaaaaa1111111111111111111111111111111aa';
const MOVED = 'bbbbbbb2222222222222222222222222222222bb';

// Runs inside the child process before the reporter. `FAKE_API` holds the
// PR's head, the status of the PR read, the existing comments and an optional
// comment that "another run" posts at the same moment as this one.
const FAKE_API = String.raw`
const https = require('node:https');
const { EventEmitter } = require('node:events');
const api = JSON.parse(process.env.FAKE_API);
const calls = [];

https.request = (options, callback) => {
    const req = new EventEmitter();
    let sent = '';
    req.setTimeout = () => {};
    req.write = (chunk) => (sent += chunk);
    req.end = () => {
        const body = sent ? JSON.parse(sent) : null;
        calls.push({ method: options.method, path: options.path, body });
        let status = 200;
        let data = null;
        if (options.method === 'GET' && /\/pulls\/\d+$/.test(options.path)) {
            status = api.prStatus;
            data = { head: { sha: api.prHead } };
        } else if (options.method === 'GET') {
            data = api.comments;
        } else if (options.method === 'POST') {
            status = 201;
            if (api.concurrentComment) {
                api.comments.push(api.concurrentComment);
            }
            data = { id: 100, body: body.body };
            api.comments.push(data);
        } else if (options.method === 'DELETE') {
            if (api.deleteFails) {
                req.emit('error', new Error('socket hang up'));

                return;
            }
            status = 204;
        }
        const res = new EventEmitter();
        res.statusCode = status;
        callback(res);
        res.emit('data', JSON.stringify(data));
        res.emit('end');
    };

    return req;
};

console.warn = console.log;
const exit = process.exit;
process.exit = (code) => {
    console.log('FAKE_API_CALLS ' + JSON.stringify(calls));
    exit(code);
};
`;

const run = ({
    outcome,
    prHead = TESTED,
    prStatus = 200,
    comments = [],
    concurrentComment = null,
    deleteFails = false,
}) => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'component-report-'));
    try {
        const output = execFileSync(
            process.execPath,
            ['-e', `${FAKE_API}\nrequire(${JSON.stringify(REPORTER)});`],
            {
                cwd,
                encoding: 'utf8',
                env: {
                    PATH: process.env.PATH,
                    GITHUB_TOKEN: 'token',
                    GITHUB_REPOSITORY: 'owner/repo',
                    PR_NUMBER: '7',
                    HEAD_SHA: TESTED,
                    RUN_URL: 'https://github.com/owner/repo/actions/runs/42',
                    TEST_OUTCOME: outcome,
                    FAKE_API: JSON.stringify({
                        prHead,
                        prStatus,
                        comments,
                        concurrentComment,
                        deleteFails,
                    }),
                },
            }
        );
        const line = output
            .split('\n')
            .find((l) => l.startsWith('FAKE_API_CALLS '));

        return {
            calls: JSON.parse(line.slice('FAKE_API_CALLS '.length)),
            log: output,
        };
    } finally {
        fs.rmSync(cwd, { recursive: true, force: true });
    }
};

const writes = ({ calls }) => calls.filter((c) => c.method !== 'GET');

const failureComment = {
    id: 1,
    body: `${MARKER}\n### ⚠️ Component tests failed`,
};

describe('report-component-test-failures', () => {
    it('posts a failure comment for the commit the PR is on', () => {
        const posted = writes(run({ outcome: 'failure' }));

        expect(posted).toHaveLength(1);
        expect(posted[0].method).toBe('POST');
        expect(posted[0].body.body).toContain(MARKER);
        expect(posted[0].body.body).toContain('commit `aaaaaaa`');
        expect(posted[0].body.body).toContain('actions/runs/42');
    });

    it('leaves the comment alone when a failing run is outdated', () => {
        expect(writes(run({ outcome: 'failure', prHead: MOVED }))).toEqual([]);
    });

    it('marks an earlier failure resolved after a passing run', () => {
        const patched = writes(
            run({ outcome: 'success', comments: [failureComment] })
        );

        expect(patched).toHaveLength(1);
        expect(patched[0].method).toBe('PATCH');
        expect(patched[0].path).toMatch(/\/issues\/comments\/1$/);
        expect(patched[0].body.body).toContain('✅');
    });

    it('leaves the comment alone when a passing run is outdated', () => {
        expect(
            writes(
                run({
                    outcome: 'success',
                    prHead: MOVED,
                    comments: [failureComment],
                })
            )
        ).toEqual([]);
    });

    it('writes nothing when the PR cannot be read', () => {
        expect(writes(run({ outcome: 'failure', prStatus: 500 }))).toEqual([]);
    });

    it('does not mark an earlier failure resolved after a cancelled run', () => {
        expect(
            writes(run({ outcome: 'cancelled', comments: [failureComment] }))
        ).toEqual([]);
    });

    it('deletes its own comment when another run posted one first', () => {
        const calls = writes(
            run({
                outcome: 'failure',
                concurrentComment: { id: 50, body: `${MARKER}\nother run` },
            })
        );

        expect(calls.map((c) => c.method)).toEqual(['POST', 'DELETE']);
        expect(calls[1].path).toMatch(/\/issues\/comments\/100$/);
    });

    it('logs a failed delete of its own duplicate, not a failed post', () => {
        const { log } = run({
            outcome: 'failure',
            concurrentComment: { id: 50, body: `${MARKER}\nother run` },
            deleteFails: true,
        });

        expect(log).toContain('Posted PR comment.');
        expect(log).toContain(
            'Could not remove a duplicate PR comment: socket hang up'
        );
        expect(log).not.toContain('Could not upsert PR comment');
    });
});
