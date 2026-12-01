import {
    Component,
    Element,
    Event,
    EventEmitter,
    Host,
    Method,
    Prop,
    State,
    Watch,
    h,
} from '@stencil/core';
import { EditorState, Transaction, Selection } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { Schema, DOMParser } from 'prosemirror-model';
import { ActionBarItem } from '../../../components/action-bar/action-bar.types';
import { ListSeparator } from '../../../components/list-item/list-item.types';
import { MenuCommandFactory } from './menu/menu-commands';
import { menuTranslationIDs, getTextEditorMenuItems } from './menu/menu-items';
import { ContentTypeConverter } from '../utils/content-type-converter';
import { MarkdownConverter } from '../utils/markdown-converter';
import { HTMLConverter } from '../utils/html-converter';
import { EditorMenuTypes, EditorTextLink } from './menu/types';
import translate from '../../../global/translations';
import { createRandomString } from '../../../util/random-string';
import { isItem } from '../../action-bar/is-item';
import { cloneDeep, debounce } from 'lodash-es';
import { resolveLanguage } from '../../../util/language';
import { Languages } from '../../date-picker/date.types';
import { CustomElementDefinition } from '../../../global/shared-types/custom-element.types';
import {
    TriggerCharacter,
    ImageInserter,
    EditorImage,
    EditorMetadata,
    EditorLink,
    InlineImages,
    isInlineImageTag,
} from '../text-editor.types';
import { imageCache } from './plugins/image/node';
import {
    buildEditorSchema,
    buildEditorPlugins,
    ContentType,
} from './editor-config';
import { EditorUiType } from '../types';
import {
    getMetadataFromDoc,
    hasMetadataChanged,
} from '../utils/metadata-utils';

const DEBOUNCE_TIMEOUT = 300;

type ToolbarItem = ActionBarItem<EditorMenuTypes> | ListSeparator;

/**
 * The ProseMirror adapter offers a rich text editing experience with markdown support.
 * [Read more...](https://prosemirror.net/)
 *
 * @exampleComponent limel-example-prosemirror-adapter-basic
 * @exampleComponent limel-example-prosemirror-adapter-with-custom-menu
 * @beta
 * @private
 */
@Component({
    tag: 'limel-prosemirror-adapter',
    shadow: { delegatesFocus: true },
    styleUrl: 'prosemirror-adapter.scss',
})
export class ProsemirrorAdapter {
    /**
     * The type of content that the editor should handle and emit, defaults to `markdown`
     *
     * Assumed to be set only once, so not reactive to changes
     */
    @Prop()
    public contentType: ContentType = 'markdown';

    /**
     * The value of the editor, expected to be markdown
     */
    @Prop()
    public value: string;

    /**
     * Defines the language for translations.
     *
     * Defaults to the `defaultLanguage` of `limel-config`, then to the language
     * of the page, then to English.
     */
    @Prop({ reflect: true })
    public language?: Languages;

    /**
     * Set to `true` to disable the field.
     * Use `disabled` to indicate that the field can normally be interacted
     * with, but is currently disabled. This tells the user that if certain
     * requirements are met, the field may become enabled again.
     */
    @Prop({ reflect: true })
    public disabled?: boolean = false;

    /**
     * set to private to avoid usage while under development
     *
     * @private
     * @alpha
     */
    @Prop()
    customElements: CustomElementDefinition[] = [];

    /**
     * Configures inline image support. When set, the editor owns the paste +
     * upload lifecycle and persists images either as the configured tag
     * carrying only a file id (`InlineImageTag`), or as a plain `<img src>`
     * (`InlineImageSrc`).
     *
     * @private
     * @alpha
     */
    @Prop()
    public inlineImages?: InlineImages;

    /**
     * set to private to avoid usage while under development
     *
     * @private
     * @alpha
     */
    @Prop()
    triggerCharacters: TriggerCharacter[] = [];

    /**
     * Specifies the visual appearance of the editor.
     */
    @Prop()
    public ui: EditorUiType = 'standard';

    /**
     * The name of the editable area, read by assistive technology.
     * Ids cannot be referenced across a shadow root, so a label that is
     * rendered outside of the adapter cannot name the editable area.
     */
    @Prop()
    public accessibleLabel?: string;

    /**
     * The description of the editable area, read by assistive technology
     * after its name.
     */
    @Prop()
    public accessibleDescription?: string;

    /**
     * A hint about what to type, which is exposed as the placeholder of the
     * editable area. It is not shown by the adapter.
     */
    @Prop()
    public accessiblePlaceholder?: string;

    /**
     * Set to `true` to indicate that the editable area is required.
     */
    @Prop()
    public required?: boolean = false;

    /**
     * Set to `true` to indicate that the current value of the editable area
     * is invalid.
     */
    @Prop()
    public invalid?: boolean = false;

    @Element()
    private host: HTMLLimelTextEditorElement;

    private portalId: string;

    @State()
    private view: EditorView;

    @State()
    private actionBarItems: ToolbarItem[] = [];

    private toolbarCache?: {
        source: ToolbarItem[];
        language: string;
        disabled: boolean;
        items: ToolbarItem[];
    };

    @State()
    private link: EditorTextLink = { href: 'https://' };

    /**
     * Open state of the dialog
     */
    @State()
    public isLinkMenuOpen: boolean = false;

    private menuCommandFactory: MenuCommandFactory;
    private schema: Schema;
    private contentConverter: ContentTypeConverter;
    private validatedInlineImages?: InlineImages;
    private actionBarElement: HTMLElement;
    private lastEmittedValue: string;

    /**
     * The value most recently delivered to the consumer via the `change`
     * event. Unlike `lastEmittedValue`, which is updated already when a
     * change is queued for the debounced emit, this is only updated when
     * the event is actually dispatched. It is used to tell a consumer's
     * echo of an emitted value apart from an intentional external update.
     * `undefined` until the first `change` event is dispatched.
     */
    private lastDispatchedValue: string;
    private changeWaiting = false;
    private transactionFired = false;
    private lastClickedPos: number | null = null;
    private focusRestoreTimeout: ReturnType<typeof setTimeout> | null = null;
    private hadFocusWhenDisabled = false;
    private metadata: EditorMetadata = { images: [], links: [] };

    /**
     *  Used to stop change event emitting as result of getting updated value from consumer
     */
    private suppressChangeEvent = false;

    /**
     * Dispatched when a change is made to the editor
     */
    @Event()
    private change: EventEmitter<string>;

    /**
     * Dispatched when a image is pasted into the editor
     *
     * @private
     * @alpha
     */
    @Event()
    private imagePasted: EventEmitter<ImageInserter>;

    /**
     * Dispatched when a image is removed from the editor
     *
     * @private
     * @alpha
     */
    @Event()
    private imageRemoved: EventEmitter<EditorImage>;

    /**
     * Dispatched when the metadata of the editor changes (images and links)
     *
     * @private
     * @alpha
     */
    @Event()
    private metadataChange: EventEmitter<EditorMetadata>;

    constructor() {
        this.portalId = createRandomString();
    }

    /**
     * Emits any pending debounced `change` event immediately.
     * Does nothing if no change is pending.
     */
    @Method()
    public async flushPendingChanges(): Promise<void> {
        this.changeEmitter.flush();
    }

    /**
     * Clear the editor's content imperatively.
     *
     * Assigning an empty `value` prop only clears the editor when the value
     * changes. The editor debounces its `change` event, so a consumer's
     * bound value can lag the live document; assigning `''` when the prop was
     * already `''` is skipped by change detection and would leave the typed
     * content untouched — for example, clearing the editor right after a
     * send. Use this to empty the editor regardless of the prop's change
     * detection.
     *
     * Does not emit a `change` event, and discards any pending debounced
     * `change` — consumers that need the final content must call
     * `flushPendingChanges()` before clearing. Consumers that mirror the
     * editor content on `change` (drafts, validation, dirty state) should
     * reset their own copy when calling this.
     */
    @Method()
    public async clear(): Promise<void> {
        if (!this.view) {
            return;
        }

        // Drop any pending debounced change so it cannot fire after this
        // clear and resurrect the old content.
        if (this.changeWaiting) {
            this.changeEmitter.cancel();
            this.changeWaiting = false;
        }

        const currentContent = this.contentConverter.serialize(
            this.view,
            this.schema
        );
        if (currentContent === '') {
            return;
        }

        await this.updateView('');
    }

    @Watch('accessibleLabel')
    @Watch('accessibleDescription')
    @Watch('accessiblePlaceholder')
    @Watch('required')
    @Watch('invalid')
    protected watchEditableAttributes() {
        this.updateEditableProps();
    }

    @Watch('disabled')
    protected watchDisabled(disabled: boolean) {
        if (disabled) {
            this.hadFocusWhenDisabled = !!this.view?.hasFocus();
            this.closeLinkMenu();
        }

        this.updateEditableProps();

        if (!disabled) {
            this.restoreFocus();
        }
    }

    @Watch('value')
    protected watchValue(newValue: string) {
        if (!this.view) {
            return;
        }

        if (this.changeWaiting) {
            if (newValue === this.lastDispatchedValue) {
                // The consumer is echoing back a value we emitted, while a
                // newer change is still pending. Ignore the echo so it does
                // not clobber the newer content in the editor.
                return;
            }

            // The consumer is intentionally setting a different value.
            // Discard the pending change and apply the new value.
            this.changeEmitter.cancel();
            this.changeWaiting = false;
        }

        const currentContent = this.contentConverter.serialize(
            this.view,
            this.schema
        );

        // If the new value is the same as the current content, do nothing
        if (newValue === currentContent) {
            return;
        }

        // Update the editor's content with the new value
        this.updateView(newValue);
    }

    public componentWillLoad() {
        this.getActionBarItems();
        this.validatedInlineImages = this.validateInlineImages();
        this.setupContentConverter();
    }

    public componentDidLoad() {
        // Stencil complains loudly about triggering rerenders in
        // componentDidLoad, but we have to, so we're using setTimeout to
        // suppress the warning. /Ads
        setTimeout(() => {
            this.initializeTextEditor();
        }, 0);
    }

    public connectedCallback() {
        if (this.view) {
            this.initializeTextEditor();
        }

        this.host.addEventListener(
            'open-editor-link-menu',
            this.handleOpenLinkMenu
        );
    }

    public disconnectedCallback() {
        // The pending caret restoration must not run against a destroyed
        // editor view. Chromium clears the click position via `blur` when a
        // focused editor is removed, but that is not guaranteed in every
        // browser.
        clearTimeout(this.focusRestoreTimeout);
        this.focusRestoreTimeout = null;
        this.lastClickedPos = null;

        imageCache.clear();

        this.host.removeEventListener(
            'open-editor-link-menu',
            this.handleOpenLinkMenu
        );
        this.view?.dom?.removeEventListener('blur', this.handleBlur);
        this.view?.dom?.removeEventListener('mousedown', this.handleMouseDown);
        this.view?.destroy();
    }

    public render() {
        return (
            <Host onFocus={this.handleFocus}>
                <div id="editor" />
                {this.renderToolbar()}
                {this.renderLinkMenu()}
            </Host>
        );
    }

    renderToolbar() {
        if (this.actionBarItems.length === 0 || this.ui === 'no-toolbar') {
            return;
        }

        return (
            <div class="toolbar">
                <limel-action-bar
                    ref={(el) => (this.actionBarElement = el)}
                    accessibleLabel={translate.get(
                        'editor-menu.toolbar',
                        this.language
                    )}
                    actions={this.getToolbarItems()}
                    onItemSelected={this.handleActionBarItem}
                />
            </div>
        );
    }

    private getToolbarItems(): ToolbarItem[] {
        const language = resolveLanguage(this.language);
        const cached = this.toolbarCache;
        if (
            cached?.source === this.actionBarItems &&
            cached.language === language &&
            cached.disabled === this.disabled
        ) {
            return cached.items;
        }

        const translated = this.actionBarItems.map((item) =>
            this.getTranslatedItem(item, language)
        );
        const items = this.disabled
            ? translated.map((item) =>
                  isItem(item) ? { ...item, disabled: true } : item
              )
            : translated;
        this.toolbarCache = {
            source: this.actionBarItems,
            language,
            disabled: this.disabled,
            items,
        };

        return items;
    }

    renderLinkMenu() {
        if (!this.isLinkMenuOpen) {
            return;
        }

        return (
            <limel-portal
                containerId={this.portalId}
                visible={this.isLinkMenuOpen}
                openDirection="top"
                inheritParentWidth={true}
                anchor={this.actionBarElement}
            >
                <limel-text-editor-link-menu
                    language={this.language}
                    link={this.link}
                    isOpen={this.isLinkMenuOpen}
                    onLinkChange={this.handleLinkChange}
                    onCancel={this.handleCancelLinkMenu}
                    onSave={this.handleSaveLinkMenu}
                />
            </limel-portal>
        );
    }

    private validateInlineImages(): InlineImages | undefined {
        const config = this.inlineImages;

        // Require a hyphen: the tag name becomes a sanitizer whitelist key, so a
        // built-in like `img` would hijack its rules and strip `src` from every
        // real image. Custom element names always have a hyphen; built-ins never.
        const isValidTagName = (name: string) =>
            /^[a-z][a-z0-9._-]*$/.test(name) && name.includes('-');

        if (
            config &&
            isInlineImageTag(config) &&
            !isValidTagName(config.tagName)
        ) {
            console.error(
                `inlineImages.tagName "${config.tagName}" is not a valid custom element name; ignoring inlineImages config.`
            );

            return undefined;
        }

        return config;
    }

    private setupContentConverter() {
        if (this.contentType === 'markdown') {
            this.contentConverter = new MarkdownConverter(
                this.customElements,
                this.language,
                this.validatedInlineImages
            );
        } else if (this.contentType === 'html') {
            this.contentConverter = new HTMLConverter(
                this.customElements,
                this.validatedInlineImages
            );
        } else {
            throw new Error(
                `Unsupported content type: ${this.contentType}. Only 'markdown' and 'html' are supported.`
            );
        }
    }

    private getActionBarItems = () => {
        this.actionBarItems = getTextEditorMenuItems();
    };

    private getTranslatedItem(item: ToolbarItem, language: string) {
        const newItem = cloneDeep(item);

        if (isItem(newItem)) {
            const translationId = menuTranslationIDs[newItem.value];

            if (translationId) {
                newItem.text = translate.get(translationId, language);
            }
        }

        return newItem;
    }

    private async initializeTextEditor() {
        this.schema = this.initializeSchema();
        const initialDoc = await this.parseInitialContent();
        this.menuCommandFactory = new MenuCommandFactory(this.schema);
        this.view = new EditorView(
            this.host.shadowRoot.querySelector('#editor'),
            {
                state: this.createEditorState(initialDoc),
                dispatchTransaction: this.handleTransaction,
                attributes: this.getEditableAttributes(),
                editable: this.isEditable,
            }
        );

        this.view.dom.addEventListener('blur', this.handleBlur);
        this.view.dom.addEventListener('mousedown', this.handleMouseDown);

        if (this.value) {
            this.updateView(this.value);
        }

        // Initialize lastEmittedValue to prevent false change events
        this.lastEmittedValue = this.contentConverter.serialize(
            this.view,
            this.schema
        );
    }

    private readonly isEditable = () => !this.disabled;

    private updateEditableProps() {
        this.view?.setProps({
            attributes: this.getEditableAttributes(),
            editable: this.isEditable,
        });
    }

    private restoreFocus() {
        const shouldRestore =
            this.hadFocusWhenDisabled &&
            document.activeElement === document.body;
        this.hadFocusWhenDisabled = false;

        if (shouldRestore) {
            this.view?.focus();
        }
    }

    private getEditableAttributes() {
        const attributes: Record<string, string> = {
            role: 'textbox',
            'aria-multiline': 'true',
        };

        if (this.accessibleLabel) {
            attributes['aria-label'] = this.accessibleLabel;
        }

        if (this.accessibleDescription) {
            attributes['aria-description'] = this.accessibleDescription;
        }

        if (this.accessiblePlaceholder) {
            attributes['aria-placeholder'] = this.accessiblePlaceholder;
        }

        if (this.required) {
            attributes['aria-required'] = 'true';
        }

        if (this.invalid) {
            attributes['aria-invalid'] = 'true';
        }

        if (this.disabled) {
            attributes['aria-disabled'] = 'true';
        }

        return attributes;
    }

    private initializeSchema() {
        return buildEditorSchema({
            customElements: this.customElements,
            contentType: this.contentType,
            language: this.language,
            inlineImages: this.validatedInlineImages,
        });
    }

    private async parseInitialContent() {
        const initialContentElement = document.createElement('div');

        if (this.value) {
            initialContentElement.innerHTML =
                await this.contentConverter.parseAsHTML(
                    this.value,
                    this.schema
                );
        } else {
            initialContentElement.innerHTML = '<p></p>';
        }

        return DOMParser.fromSchema(this.schema).parse(initialContentElement);
    }

    private createEditorState(initialDoc) {
        return EditorState.create({
            doc: initialDoc,
            plugins: buildEditorPlugins({
                schema: this.schema,
                menuCommandFactory: this.menuCommandFactory,
                contentConverter: this.contentConverter,
                language: this.language,
                contentType: this.contentType,
                triggerCharacters: this.triggerCharacters,
                inlineImages: this.validatedInlineImages,
                onNewLinkSelection: this.handleNewLinkSelection,
                onImagePasted: this.imagePasted.emit,
                onActiveItemsChange: this.updateActiveActionBarItems,
            }),
        });
    }

    private updateActiveActionBarItems = (
        activeTypes: Record<EditorMenuTypes, boolean>,
        allowedTypes: Record<EditorMenuTypes, boolean>
    ) => {
        this.actionBarItems = getTextEditorMenuItems().map((item) => {
            if (isItem(item)) {
                return {
                    ...item,
                    selected: activeTypes[item.value],
                    // eslint-disable-next-line unicorn/no-computed-property-existence-check -- reads a boolean value, not key existence
                    disabled: !allowedTypes[item.value],
                };
            }

            return item;
        });
    };

    private async updateView(content: string) {
        // Reset in a `finally` so a rejection from `parseAsHTML` (or any
        // failure below) cannot leave the flag stuck `true`, which would
        // silently suppress every future `change` event for this instance.
        this.suppressChangeEvent = true;
        try {
            const html = await this.contentConverter.parseAsHTML(
                content,
                this.schema
            );
            const prosemirrorDOMparser = DOMParser.fromSchema(
                this.view.state.schema
            );
            const domParser = new window.DOMParser();
            const doc = domParser.parseFromString(html, 'text/html');
            const prosemirrorDoc = prosemirrorDOMparser.parse(doc.body);
            const tr = this.view.state.tr;
            tr.replaceWith(0, tr.doc.content.size, prosemirrorDoc.content);
            this.view.dispatch(tr);

            // Keep the change-dedup baseline in sync with programmatically-set
            // content. Without this, `lastEmittedValue` would still reflect
            // the pre-update content, so a later user edit back to that old
            // value (e.g. clearing a seeded value) would be wrongly suppressed
            // and no `change` event would be emitted.
            this.lastEmittedValue = this.contentConverter.serialize(
                this.view,
                this.schema
            );

            const metadata = getMetadataFromDoc(this.view.state.doc);
            this.metadataEmitter(metadata);
        } finally {
            this.suppressChangeEvent = false;
        }
    }

    private handleTransaction = (transaction: Transaction) => {
        this.transactionFired = true;
        const newState = this.view.state.apply(transaction);
        this.view.updateState(newState);

        if (this.suppressChangeEvent || transaction.getMeta('pointer')) {
            return;
        }

        const content = this.contentConverter.serialize(this.view, this.schema);

        if (content === this.lastEmittedValue) {
            return;
        }

        const metadata = getMetadataFromDoc(newState.doc);
        this.metadataEmitter(metadata);

        this.lastEmittedValue = content;
        this.changeWaiting = true;
        this.changeEmitter(content);
    };

    private metadataEmitter(metadata: EditorMetadata) {
        if (!hasMetadataChanged(this.metadata, metadata)) {
            return;
        }

        this.removeImagesFromCache(this.metadata, metadata);
        this.metadata = metadata;
        this.metadataChange.emit(metadata);
    }

    // When the deprecated metadata events are removed, this cache eviction
    // must be kept: re-derive the removed fileInfoIds from the node attrs so
    // pasted images still get evicted from `imageCache` when deleted.
    private removeImagesFromCache(
        oldMetadata: EditorMetadata,
        newMetadata: EditorMetadata
    ) {
        const removedImages = oldMetadata.images.filter((oldImage) =>
            newMetadata.images.every(
                (newImage) => newImage.fileInfoId !== oldImage.fileInfoId
            )
        );

        for (const image of removedImages) {
            imageCache.delete(image.fileInfoId);
            this.imageRemoved.emit(image);
        }
    }

    private handleActionBarItem = (
        event: CustomEvent<ActionBarItem<EditorMenuTypes>>
    ) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        const { value } = event.detail;

        if (value === EditorMenuTypes.Link) {
            this.isLinkMenuOpen = true;

            return;
        }

        const actionBarEvent = new CustomEvent('actionBarItemClick', {
            detail: event.detail,
        });
        this.view.dom.dispatchEvent(actionBarEvent);
    };

    private handleCancelLinkMenu = (event: CustomEvent<void>) => {
        event.preventDefault();
        event.stopPropagation();

        this.closeLinkMenu();
    };

    private closeLinkMenu() {
        this.isLinkMenuOpen = false;
        this.link = { text: '', href: 'https://' };
    }

    private handleSaveLinkMenu = () => {
        this.isLinkMenuOpen = false;

        const saveLinkEvent = new CustomEvent('saveLinkMenu', {
            detail: {
                type: EditorMenuTypes.Link,
                link: this.link,
            },
        });
        this.view.dom.dispatchEvent(saveLinkEvent);

        this.link = { href: 'https://' };
    };

    private handleLinkChange = (event: CustomEvent<EditorTextLink>) => {
        this.link = event.detail;
    };

    private handleFocus = () => {
        if (this.disabled) {
            return;
        }

        this.view?.focus();

        // Workaround: On some focus interactions (especially clicking the first line and the last line),
        // ProseMirror does not dispatch a transaction or update the selection. This can cause
        // the cursor to fall back to the end of the document instead of placing it where the user clicked.
        //
        // To detect this, we wait one tick after focus. If no transaction has fired by then,
        // we assume the selection is unresolved and manually move the cursor to the last clicked position.
        //
        // The clicked position is only meaningful for the focus event that the
        // click itself triggered, so it is consumed here and cleared on blur.
        // Focus regained without a click (e.g. switching back to the window)
        // must leave the selection untouched.
        this.transactionFired = false;
        this.focusRestoreTimeout = setTimeout(() => {
            const clickedPos = this.lastClickedPos;
            this.lastClickedPos = null;
            if (
                this.transactionFired ||
                clickedPos === null ||
                clickedPos > this.view.state.doc.content.size
            ) {
                return;
            }

            const { doc, tr } = this.view.state;
            const resolvedPos = doc.resolve(clickedPos);
            const selection = Selection.near(resolvedPos);
            tr.setMeta('pointer', true);
            this.view.dispatch(tr.setSelection(selection));
        }, 0);
    };

    // eslint-disable-next-line unicorn/prefer-default-parameters -- a default parameter would not cover an empty string
    private handleNewLinkSelection = (text: string, href: string) => {
        this.link.text = text;
        this.link.href = href || 'https://';
    };

    private handleOpenLinkMenu = (event: CustomEvent<EditorLink>) => {
        event.stopImmediatePropagation();
        const { href, text } = event.detail;
        this.link = { href: href, text: text };
        this.isLinkMenuOpen = true;
    };

    private handleMouseDown = (event: MouseEvent) => {
        const coords = { left: event.clientX, top: event.clientY };
        const result = this.view.posAtCoords(coords);
        this.lastClickedPos = result?.pos ?? null;
    };

    private changeEmitter = debounce((value: string) => {
        // Record the dispatched value before emitting, so that a consumer
        // that synchronously echoes the value back is correctly ignored.
        this.lastDispatchedValue = value;
        this.change.emit(value);
        this.changeWaiting = false;
    }, DEBOUNCE_TIMEOUT);

    private handleBlur = () => {
        this.lastClickedPos = null;
        this.changeEmitter.flush();
    };
}
