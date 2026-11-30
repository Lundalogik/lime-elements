import { Component, h, Host, Prop, Watch } from '@stencil/core';
import { Languages } from './../date-picker/date.types';
import translate from './../../global/translations';
import { AiAvatarMode, AiAvatarVariant } from './ai-avatar.types';

const SUPPORTED_VARIANTS: ReadonlySet<AiAvatarVariant> = new Set([
    'detailed',
    'minimal',
    'solid',
    'outlined',
]);

/**
 * All colors used in the avatar SVG, grouped by purpose.
 */
const colors = {
    // ----- Brand colors (each used across many gradients, exposed as CSS
    //       custom properties so consumers can retheme the avatar with their
    //       own palette). These are the high-impact knobs — changing any one
    //       of them ripples through every gradient that references it.
    // Brand props chain: explicit override → Lime brand color → hardcoded
    // RGB triplet. The triplet is the final safety net so an exported
    // standalone SVG (or a consumer page without Lime's `--lime-brand-color-*`
    // defined) still renders correctly instead of falling through to `fill:
    // black`.
    primary:
        'var(--ai-avatar-primary-color, rgb(var(--lime-brand-color-ocean-teal, 111, 205, 182)))',
    accent: 'var(--ai-avatar-accent-color, rgb(var(--lime-brand-color-aqua, 166, 239, 255)))',
    orbEdge:
        'var(--ai-avatar-orb-edge-color, rgb(var(--lime-brand-color-sunny-orange, 254, 176, 0)))',
    ringAccent:
        'var(--ai-avatar-hover-ring-accent-color, rgb(var(--lime-brand-color-lime-green, 190, 224, 52)))',

    // ----- Hover halo color (exposed; visible only on hover) -----
    glowFill:
        'var(--ai-avatar-hover-glow-color, rgb(var(--lime-brand-color-bubble-gum, 255, 166, 234)))',

    // ----- The light-ball's brightest stop — the rotating bright spot
    //       inside the orb during `thinking` mode. Exposed because the
    //       motion of the light-ball draws the eye, and changing this tint
    //       has clear visible impact during the thinking animation.
    lightBall0:
        'var(--ai-avatar-orb-inner-highlight-color, rgb(var(--lime-brand-color-aqua, 166, 239, 255)))',

    // ----- Face -----
    starsEyesMouth:
        'var(--ai-avatar-stars-eyes-mouth-color, var(--limel-ai-avatar-stars-eyes-mouth-color, #FFFFFF))',

    // ----- Internal gradient stops (not exposed; would only nudge subtle
    //       shading, low visual return on consumer customization).
    innerHighlight: '#00CFFF',
    lightBall1: '#60D4EF',
    innerDark0: '#48359C',
    innerDark1: '#49B1C9',
    innerLight0: '#8D80EF',
    innerLight1: '#887CEA',
    innerLight2: '#7A70DC',
    innerLight3: '#635DC5',
    innerLight4: '#4443A5',
    innerLight5: '#2E318F',
    shine1: '#010000',
    shine2: '#080104',
    shine3: '#14030A',
    shine4: '#250613',
    shine5: '#3B0A1F',
    shine6: '#560F2D',
    shine7: '#543EB4',
    shine8: '#5E45CE',
    shine9: '#6D53DF',
    greyMid: '#8D8D8D',
    greyDark: '#272727',

    // ----- Neutrals -----
    white: 'white',
    black: 'black',
} as const;

/**
 * This component displays an avatar, representing Lime AI assistants.
 *
 * :::warning
 * This is a private component used internally in Lime's various applications,
 * which is the reason for having it in Lime Elements —to ease the distribution
 * of the component across all our apps.
 *
 * 3rd party developers are not allowed use this component directly.
 * :::
 *
 * @private
 * @exampleComponent limel-example-ai-avatar-basic
 * @exampleComponent limel-example-ai-avatar-variant
 * @exampleComponent limel-example-ai-avatar-mode
 * @exampleComponent limel-example-ai-avatar-branded
 * @exampleComponent limel-example-ai-avatar-export
 */
@Component({
    tag: 'limel-ai-avatar',
    shadow: true,
    styleUrl: 'ai-avatar.scss',
})
export class AiAvatar {
    /**
     * @deprecated Use the `mode` property with the value `thinking` instead.
     * This property will be removed in a future major version.
     *
     * Until removal, setting this to `true` is bridged to `mode="thinking"`
     * when `mode` is at its default (`idle`); an explicit `mode` value
     * always wins, so consumers can migrate by replacing `isThinking={true}`
     * with `mode="thinking"` without coordination.
     */
    @Prop({ reflect: true })
    public isThinking = false;

    public componentWillLoad() {
        if (this.isThinking) {
            this.warnIsThinkingDeprecation();
        }
    }

    @Watch('isThinking')
    protected onIsThinkingChange(value: boolean) {
        if (value) {
            this.warnIsThinkingDeprecation();
        }
    }

    private warnIsThinkingDeprecation() {
        console.warn(
            'limel-ai-avatar: the `isThinking` prop is deprecated and will be removed in a future major version. Use `mode="thinking"` instead.'
        );
    }

    /**
     * Represents the current activity of the AI agent. The avatar uses this
     * to drive its visual state and animations. Defaults to `idle`.
     */
    @Prop({ reflect: true })
    public mode: AiAvatarMode = 'idle';

    /**
     * Selects the avatar's visual style. The `detailed` variant is the fully
     * detailed orb; the `minimal` variant is a simplified design with a
     * single gradient orb, a stroked outline, and a soft halo. Eye and
     * mouth shapes (and all animations driving them) are shared across
     * variants.
     */
    @Prop({ reflect: true })
    public variant: AiAvatarVariant = 'minimal';

    /**
     * Defines the language for translations.
     *
     * Defaults to the `defaultLanguage` of `limel-config`, then to the language
     * of the page, then to English.
     */
    @Prop({ reflect: true })
    public language?: Languages;

    public render() {
        // Bridge the deprecated `isThinking` prop to `mode="thinking"` during
        // the deprecation window. Only applies when the consumer hasn't moved
        // to setting `mode` explicitly, so it doesn't override deliberate
        // mode values.
        const effectiveMode =
            this.isThinking && this.mode === 'idle' ? 'thinking' : this.mode;

        // `variant` is interpolated straight into the SVG class. Without a
        // runtime check, a typo (`variant="minmal"`) produces a class that
        // matches none of the variant-specific SCSS blocks, leaving all body
        // groups visible at once. Validate and fall back to `'minimal'` so
        // unsupported values can't render as a broken composite.
        const effectiveVariant = SUPPORTED_VARIANTS.has(this.variant)
            ? this.variant
            : 'minimal';
        if (effectiveVariant !== this.variant) {
            console.warn(
                `limel-ai-avatar: unsupported variant "${this.variant}"; falling back to "minimal".`
            );
        }

        return (
            <Host role="img" aria-label={this.getHostAriaLabel(effectiveMode)}>
                {this.renderAvatar(effectiveMode, effectiveVariant)}
            </Host>
        );
    }

    private getHostAriaLabel(mode: AiAvatarMode): string {
        const baseLabel = this.getTranslation('ai-avatar.label');
        if (mode === 'idle') {
            return baseLabel;
        }

        // `translate.get` returns the raw key when no translation exists.
        // Catch that so screen readers never announce a literal key — and
        // warn so a JS consumer passing an unknown mode at runtime can
        // diagnose it.
        const modeKey = `ai-avatar.mode.${mode}`;
        const modeLabel = this.getTranslation(modeKey);
        if (modeLabel === modeKey) {
            console.warn(
                `limel-ai-avatar: no translation for mode "${mode}"; falling back to base label.`
            );

            return baseLabel;
        }

        return `${baseLabel} (${modeLabel})`;
    }

    private renderAvatar(
        mode: AiAvatarMode,
        variant: AiAvatarVariant = this.variant
    ) {
        return (
            <svg
                class={`avatar mode-${mode} variant-${variant}`}
                viewBox="0 0 740 740"
                xmlns="http://www.w3.org/2000/svg"
                role="presentation"
                aria-hidden="true"
            >
                <g class="ring-group" filter="url(#aiAvatar-blurHoverOuter)">
                    <g
                        class="ring"
                        filter="url(#aiAvatar-blurHoverRing)"
                        style={{ mixBlendMode: 'color-dodge' }}
                    >
                        <path
                            d="M369.892 67.6453C536.826 67.6453 672.139 202.948 672.139 369.892C672.139 536.837 536.816 672.139 369.892 672.139C202.969 672.139 67.6452 536.816 67.6451 369.892C67.6451 202.969 202.968 67.6453 369.892 67.6453ZM369.893 97.5906C219.507 97.5906 97.5904 219.508 97.5904 369.893C97.5905 520.279 219.507 642.195 369.893 642.195C520.279 642.195 642.195 520.298 642.195 369.893C642.195 219.489 520.288 97.5907 369.893 97.5906Z"
                            fill="url(#aiAvatar-hoverRing)"
                        />
                    </g>
                    <g
                        class="glow"
                        transform="scale(0.9)"
                        filter="url(#aiAvatar-blurHoverGlow)"
                        style={{ mixBlendMode: 'plus-lighter' }}
                    >
                        <path
                            d="M521.016 108.139C665.585 191.606 715.119 376.438 631.646 521.016C548.174 665.595 363.329 715.108 218.769 631.646C74.2092 548.185 24.6774 363.329 108.139 218.769C191.601 74.2093 376.456 24.6774 521.016 108.139ZM506.937 133.894C374.486 57.4233 206.016 101.246 130.657 231.772C55.2971 362.298 101.581 530.11 234.032 606.581C366.483 683.051 534.944 639.245 610.313 508.702C685.682 378.159 639.397 210.369 506.937 133.894Z"
                            fill={colors.glowFill}
                        />
                    </g>
                </g>
                <g class="body variant-detailed-body">
                    <path
                        class="outer-ring"
                        d="M369.841 80.23C529.796 80.2302 659.452 209.876 659.452 369.841C659.452 529.806 529.786 659.452 369.841 659.453C209.896 659.453 80.2301 529.786 80.23 369.841C80.23 209.896 209.896 80.23 369.841 80.23ZM369.84 104.577C223.416 104.577 104.283 223.643 104.283 369.996C104.283 516.348 223.426 635.406 369.84 635.406L369.85 635.396C516.285 635.396 635.409 516.338 635.409 369.986C635.409 302.069 609.751 240.032 567.619 193.043C566.899 192.227 566.179 191.429 565.45 190.642C565.09 190.253 564.73 189.875 564.371 189.486C550.073 174.118 533.977 160.421 516.412 148.756C474.376 120.849 423.975 104.577 369.84 104.577Z"
                        fill="url(#aiAvatar-bigOutline)"
                    />
                    <g class="body-background">
                        <path
                            class="dark-ball"
                            d="M370.114 585.766C489.215 585.766 585.766 489.215 585.766 370.114C585.766 251.012 489.215 154.462 370.114 154.462C251.013 154.462 154.462 251.012 154.462 370.114C154.462 489.215 251.013 585.766 370.114 585.766Z"
                            fill="url(#aiAvatar-darkBall)"
                        />
                        <mask
                            id="aiAvatar-bgMask"
                            style={{ maskType: 'alpha' }}
                            maskUnits="userSpaceOnUse"
                            x="182"
                            y="182"
                            width="376"
                            height="376"
                        >
                            <path
                                d="M370.114 557.432C473.567 557.432 557.432 473.567 557.432 370.114C557.432 266.661 473.567 182.795 370.114 182.795C266.661 182.795 182.796 266.661 182.796 370.114C182.796 473.567 266.661 557.432 370.114 557.432Z"
                                fill={colors.black}
                            />
                        </mask>
                        <g mask="url(#aiAvatar-bgMask)">
                            <path
                                class="light-ball"
                                d="M409.467 585.766C528.568 585.766 625.119 489.215 625.119 370.114C625.119 251.012 528.568 154.462 409.467 154.462C290.365 154.462 193.814 251.012 193.814 370.114C193.814 489.215 290.365 585.766 409.467 585.766Z"
                                fill="url(#aiAvatar-lightBall)"
                            />
                        </g>
                    </g>
                    <g class="inside">
                        <path
                            opacity="0.8"
                            d="M552.097 451.055C552.097 531.302 470.7 596.36 370.295 596.36C269.891 596.36 188.486 531.302 188.486 451.055C188.486 370.807 262.461 287.679 362.866 287.679C463.27 287.679 552.089 370.799 552.089 451.055H552.097Z"
                            fill="url(#aiAvatar-innerDark)"
                            style={{ mixBlendMode: 'overlay' }}
                        />
                        <path
                            opacity="0.3"
                            d="M585.191 370.295C585.191 488.794 488.793 585.192 370.295 585.192C251.796 585.192 155.39 488.786 155.39 370.295C155.39 251.805 251.804 155.391 370.295 155.391C414.102 155.391 454.887 168.566 488.904 191.162C503.118 200.607 516.143 211.697 527.713 224.14C528.004 224.455 528.295 224.762 528.587 225.076C529.177 225.714 529.759 226.359 530.342 227.02C564.437 265.066 585.199 315.296 585.199 370.287L585.191 370.295Z"
                            fill="url(#aiAvatar-innerLight)"
                            style={{ mixBlendMode: 'screen' }}
                        />
                    </g>
                    <g class="shape">
                        <path
                            opacity="0.5"
                            d="M370.295 144.23C245.445 144.23 144.23 245.445 144.23 370.295C144.23 495.145 245.445 596.359 370.295 596.359C495.145 596.359 596.36 495.16 596.36 370.295C596.36 245.429 495.153 144.23 370.295 144.23ZM370.295 585.191C251.812 585.191 155.398 488.793 155.398 370.295C155.398 251.796 251.804 155.39 370.295 155.39C414.102 155.39 454.887 168.566 488.904 191.162C503.118 200.606 516.144 211.696 527.713 224.139C528.005 224.454 528.296 224.761 528.587 225.076C529.177 225.713 529.76 226.359 530.342 227.02C564.437 265.066 585.2 315.296 585.2 370.287C585.2 488.785 488.801 585.183 370.303 585.183L370.295 585.191Z"
                            fill="url(#aiAvatar-outline)"
                        />
                        <g opacity="0.6" style={{ mixBlendMode: 'color-burn' }}>
                            <path
                                d="M370.295 585.192C251.813 585.192 155.399 488.794 155.399 370.295C155.399 251.797 251.805 155.391 370.295 155.391C414.103 155.391 454.888 168.566 488.904 191.162C503.118 200.607 516.144 211.697 527.714 224.14C528.005 224.455 528.296 224.762 528.587 225.076C529.178 225.714 529.76 226.359 530.342 227.02C564.438 265.066 585.2 315.296 585.2 370.287C585.2 488.786 488.802 585.184 370.303 585.184L370.295 585.192Z"
                                fill="url(#aiAvatar-darkerFace)"
                            />
                        </g>
                        <path
                            opacity="0.8"
                            d="M585.192 370.295C585.192 488.794 488.793 585.192 370.295 585.192C251.796 585.192 155.39 488.786 155.39 370.295C155.39 251.805 251.804 155.391 370.295 155.391C414.102 155.391 454.887 168.566 488.904 191.162H488.88C488.88 191.162 354.664 144.774 308.37 185.858C283.538 207.895 314.831 225.848 338.805 251.797C362.873 277.848 338.805 287.678 280.909 310.684C233.788 329.408 219.968 424.468 275.793 476.571C331.611 528.666 508.753 502.614 525.124 457.957C541.502 413.3 412.937 465.646 422.413 435.628C435.809 393.206 525.871 365.659 537.779 322.505C550.821 275.212 542.667 241.715 530.334 227.02C564.429 265.066 585.192 315.296 585.192 370.287V370.295Z"
                            fill="url(#aiAvatar-shine)"
                            style={{ mixBlendMode: 'screen' }}
                        />
                        <g
                            opacity="0.5"
                            style={{ mixBlendMode: 'color-dodge' }}
                        >
                            <path
                                d="M585.192 370.295C585.192 488.794 488.793 585.192 370.295 585.192C251.796 585.192 155.39 488.786 155.39 370.295C155.39 251.805 251.804 155.391 370.295 155.391C414.102 155.391 454.887 168.566 488.904 191.162H488.88C488.88 191.162 354.664 144.774 308.37 185.858C283.538 207.895 314.831 225.848 338.805 251.797C362.873 277.848 338.805 287.678 280.909 310.684C233.788 329.408 219.968 424.468 275.793 476.571C331.611 528.666 508.753 502.614 525.124 457.957C541.502 413.3 412.937 465.646 422.413 435.628C435.809 393.206 525.871 365.659 537.779 322.505C550.821 275.212 542.667 241.715 530.334 227.02C564.429 265.066 585.192 315.296 585.192 370.287V370.295Z"
                                fill="url(#aiAvatar-shine)"
                                style={{ mixBlendMode: 'screen' }}
                            />
                        </g>
                    </g>
                    <g class="reflections">
                        <path
                            opacity="0.3"
                            d="M565.106 485.07C525.777 551.679 453.25 596.352 370.295 596.352C245.445 596.352 144.23 495.153 144.23 370.295C144.23 311.038 167.039 257.078 204.361 216.765C184.503 250.411 173.099 289.654 173.099 331.556C173.099 456.406 274.298 557.621 399.164 557.621C464.749 557.621 523.81 529.688 565.106 485.078V485.07Z"
                            fill="url(#aiAvatar-reflectLighten)"
                        />
                        <path
                            opacity="0.3"
                            d="M524.935 519.394C485.882 560.069 430.93 585.396 370.067 585.396C251.506 585.396 155.399 489.29 155.399 370.72C155.399 309.858 180.726 254.921 221.417 215.86C184.228 254.457 161.349 306.961 161.349 364.778C161.349 483.339 257.464 579.446 376.017 579.446C433.85 579.446 486.338 556.582 524.935 519.379V519.394Z"
                            fill="url(#aiAvatar-reflectScreen)"
                            style={{ mixBlendMode: 'screen' }}
                        />
                        <g
                            opacity="0.4"
                            filter="url(#aiAvatar-blurInner)"
                            style={{ mixBlendMode: 'plus-lighter' }}
                        >
                            <path
                                d="M525.163 502.101C488.232 540.565 436.267 564.515 378.713 564.515C266.595 564.515 175.712 473.632 175.712 361.508C175.712 303.953 199.663 252.003 238.142 215.065C202.975 251.564 181.339 301.214 181.339 355.888C181.339 468.006 272.229 558.889 384.339 558.889C439.029 558.889 488.664 537.268 525.163 502.086V502.101Z"
                                fill={colors.innerHighlight}
                                style={{ mixBlendMode: 'screen' }}
                            />
                        </g>
                        <path
                            opacity="0.8"
                            d="M493.579 194.247C426.262 150.078 320.53 137.312 251.316 208.202C183.472 277.691 254.11 331.005 349.564 324.678C429.859 319.357 464.922 355.192 490.974 387.941C517.025 420.69 572.284 424.224 578.053 363.377C583.295 308.047 547.736 229.775 493.579 194.24V194.247Z"
                            fill="url(#aiAvatar-glowBig)"
                            style={{ mixBlendMode: 'screen' }}
                        />
                        <path
                            opacity="0.5"
                            d="M526.51 332.514C560.621 298.403 560.621 243.098 526.51 208.987C492.399 174.876 437.094 174.876 402.983 208.987C368.872 243.098 368.872 298.403 402.983 332.514C437.094 366.625 492.399 366.626 526.51 332.514Z"
                            fill="url(#aiAvatar-glowSphere)"
                            style={{ mixBlendMode: 'screen' }}
                        />
                        <g
                            opacity="0.5"
                            filter="url(#aiAvatar-blurHighlight)"
                            style={{ mixBlendMode: 'plus-lighter' }}
                        >
                            <path
                                d="M530.18 271.735C543.907 254.294 532.912 222.745 505.623 201.269C478.335 179.793 445.086 176.522 431.359 193.963C417.633 211.404 428.628 242.953 455.916 264.429C483.205 285.905 516.454 289.176 530.18 271.735Z"
                                fill="url(#aiAvatar-glowHighlight)"
                                style={{ mixBlendMode: 'screen' }}
                            />
                        </g>
                    </g>
                </g>
                <g
                    class="body variant-minimal-body"
                    transform="translate(46 46) scale(0.92)"
                >
                    <path
                        class="glow-minimal"
                        d="M352.301 645.893C514.444 645.893 645.891 514.446 645.891 352.303C645.891 190.16 514.444 58.7127 352.301 58.7127C190.158 58.7127 58.7111 190.16 58.7111 352.303C58.7111 514.446 190.158 645.893 352.301 645.893Z"
                        fill="url(#aiAvatar-minimal)"
                    />
                    <path
                        class="dark-ball"
                        d="M352.301 587.182C482.01 587.182 587.18 482.013 587.18 352.304C587.18 222.595 482.01 117.426 352.301 117.426C222.593 117.426 117.424 222.595 117.424 352.304C117.424 482.013 222.593 587.182 352.301 587.182Z"
                        fill="url(#aiAvatar-minimal)"
                    />
                    <path
                        class="light-ball"
                        d="M421.952 396.298C484.908 396.298 535.953 345.253 535.953 282.298C535.953 219.343 484.908 168.298 421.952 168.298C358.997 168.298 307.953 219.343 307.953 282.298C307.953 345.253 358.997 396.298 421.952 396.298Z"
                        fill={colors.white}
                    />
                    <path
                        class="outer-ring"
                        d="M351.971 76.01C504.558 76.0101 628.278 199.73 628.278 352.317C628.278 504.903 504.558 628.623 351.971 628.623C199.384 628.623 75.6645 504.903 75.6644 352.317C75.6644 199.73 199.384 76.01 351.971 76.01Z"
                        stroke="url(#aiAvatar-minimal)"
                        stroke-width="31"
                        fill="none"
                    />
                </g>
                <g
                    class="body variant-solid-body"
                    transform="translate(46 46) scale(0.92)"
                >
                    <path
                        class="dark-ball"
                        d="M352.301 587.182C482.01 587.182 587.18 482.013 587.18 352.304C587.18 222.595 482.01 117.426 352.301 117.426C222.593 117.426 117.424 222.595 117.424 352.304C117.424 482.013 222.593 587.182 352.301 587.182Z"
                    />
                    <path
                        class="outer-ring"
                        d="M351.971 76.01C504.558 76.0101 628.278 199.73 628.278 352.317C628.278 504.903 504.558 628.623 351.971 628.623C199.384 628.623 75.6645 504.903 75.6644 352.317C75.6644 199.73 199.384 76.01 351.971 76.01Z"
                    />
                </g>
                <g class="face">
                    <path
                        class="mouth"
                        d="M379.952 470.07C358.436 470.07 340.993 457.87 340.993 449.467C340.993 446.501 343.413 444.097 346.399 444.097C346.399 444.097 359.095 444.097 379.952 444.097C400.809 444.097 413.506 444.097 413.506 444.097C416.491 444.097 418.911 446.501 418.911 449.467C418.911 456.69 401.469 470.07 379.952 470.07Z"
                        fill={colors.starsEyesMouth}
                    />
                    <path
                        class="eye eye-left"
                        d="M302.23 426.8C301.442 429.87 295.735 429.945 294.881 426.894C290.963 412.947 283.999 393.474 273.633 383.121C263.751 373.251 245.844 366.751 232.31 362.992C229.208 362.13 229.274 355.991 232.395 355.189C245.919 351.721 263.765 345.568 273.628 335.717C283.985 325.373 290.944 305.558 294.862 291.311C295.707 288.242 301.46 288.316 302.235 291.4C305.81 305.638 312.328 325.392 322.666 335.712C332.516 345.549 350.718 351.698 364.576 355.171C367.715 355.958 367.781 362.158 364.66 363.007C350.794 366.765 332.539 373.261 322.666 383.121C312.324 393.451 305.801 412.862 302.225 426.8H302.23Z"
                        fill={colors.starsEyesMouth}
                    />
                    <path
                        class="eye eye-right"
                        d="M302.23 426.8C301.442 429.87 295.735 429.945 294.881 426.894C290.963 412.947 283.999 393.474 273.633 383.121C263.751 373.251 245.844 366.751 232.31 362.992C229.208 362.13 229.274 355.991 232.395 355.189C245.919 351.721 263.765 345.568 273.628 335.717C283.985 325.373 290.944 305.558 294.862 291.311C295.707 288.242 301.46 288.316 302.235 291.4C305.81 305.638 312.328 325.392 322.666 335.712C332.516 345.549 350.718 351.698 364.576 355.171C367.715 355.958 367.781 362.158 364.66 363.007C350.794 366.765 332.539 373.261 322.666 383.121C312.324 393.451 305.801 412.862 302.225 426.8H302.23Z"
                        fill={colors.starsEyesMouth}
                    />
                </g>
                <g class="typing-ellipsis">
                    <circle class="circle" cx="340" cy="620" r="10" />
                    <circle class="circle" cx="370" cy="620" r="10" />
                    <circle class="circle" cx="400" cy="620" r="10" />
                </g>
                {this.renderDefs()}
            </svg>
        );
    }

    private renderDefs() {
        return (
            <defs>
                <filter
                    id="aiAvatar-blurHoverOuter"
                    x="17.7349"
                    y="17.7349"
                    width="704.322"
                    height="704.32"
                    filterUnits="userSpaceOnUse"
                    color-interpolation-filters="sRGB"
                >
                    <feFlood flood-opacity="0" result="BackgroundImageFix" />
                    <feBlend
                        mode="normal"
                        in="SourceGraphic"
                        in2="BackgroundImageFix"
                        result="shape"
                    />
                    <feGaussianBlur
                        stdDeviation="24.9308"
                        result="effect1_foregroundBlur"
                    />
                </filter>
                <filter
                    id="aiAvatar-blurHoverRing"
                    x="33.6395"
                    y="33.6397"
                    width="672.505"
                    height="672.505"
                    filterUnits="userSpaceOnUse"
                    color-interpolation-filters="sRGB"
                >
                    <feFlood flood-opacity="0" result="BackgroundImageFix" />
                    <feBlend
                        mode="normal"
                        in="SourceGraphic"
                        in2="BackgroundImageFix"
                        result="shape"
                    />
                    <feGaussianBlur
                        stdDeviation="17.0028"
                        result="effect1_foregroundBlur"
                    />
                </filter>
                <filter
                    id="aiAvatar-blurHoverGlow"
                    x="-33.2236"
                    y="-33.2236"
                    width="806.239"
                    height="806.237"
                    filterUnits="userSpaceOnUse"
                    color-interpolation-filters="sRGB"
                >
                    <feFlood flood-opacity="0" result="BackgroundImageFix" />
                    <feBlend
                        mode="normal"
                        in="SourceGraphic"
                        in2="BackgroundImageFix"
                        result="shape"
                    />
                    <feGaussianBlur
                        stdDeviation="50.41"
                        result="effect1_foregroundBlur"
                    />
                </filter>
                <filter
                    id="aiAvatar-blurInner"
                    x="152.712"
                    y="192.065"
                    width="395.451"
                    height="395.451"
                    filterUnits="userSpaceOnUse"
                    color-interpolation-filters="sRGB"
                >
                    <feFlood flood-opacity="0" result="BackgroundImageFix" />
                    <feBlend
                        mode="normal"
                        in="SourceGraphic"
                        in2="BackgroundImageFix"
                        result="shape"
                    />
                    <feGaussianBlur
                        stdDeviation="11.5"
                        result="effect1_foregroundBlur"
                    />
                </filter>
                <filter
                    id="aiAvatar-blurHighlight"
                    x="361.049"
                    y="118.353"
                    width="239.442"
                    height="228.991"
                    filterUnits="userSpaceOnUse"
                    color-interpolation-filters="sRGB"
                >
                    <feFlood flood-opacity="0" result="BackgroundImageFix" />
                    <feBlend
                        mode="normal"
                        in="SourceGraphic"
                        in2="BackgroundImageFix"
                        result="shape"
                    />
                    <feGaussianBlur
                        stdDeviation="32.2"
                        result="effect1_foregroundBlur"
                    />
                </filter>
                <linearGradient
                    id="aiAvatar-hoverRing"
                    x1="216.322"
                    y1="643.37"
                    x2="512.34"
                    y2="116.198"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop stop-color={colors.accent} />
                    <stop offset="0.22" stop-color={colors.primary} />
                    <stop offset="0.71" stop-color={colors.primary} />
                    <stop offset="1" stop-color={colors.accent} />
                </linearGradient>
                <linearGradient
                    id="aiAvatar-bigOutline"
                    x1="222.691"
                    y1="631.886"
                    x2="506.334"
                    y2="126.753"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop stop-color={colors.accent} />
                    <stop offset="0.403846" stop-color={colors.primary} />
                    <stop offset="0.774038" stop-color={colors.ringAccent} />
                    <stop offset="1" stop-color={colors.accent} />
                </linearGradient>
                <radialGradient
                    id="aiAvatar-darkBall"
                    cx="0"
                    cy="0"
                    r="1"
                    gradientUnits="userSpaceOnUse"
                    gradientTransform="translate(370.114 370.114) scale(215.652 215.652)"
                >
                    <stop offset="0.841346" stop-color={colors.primary} />
                    <stop offset="1" stop-color={colors.orbEdge} />
                </radialGradient>
                <radialGradient
                    id="aiAvatar-lightBall"
                    cx="0"
                    cy="0"
                    r="1"
                    gradientUnits="userSpaceOnUse"
                    gradientTransform="translate(409.467 370.114) scale(215.652 215.652)"
                >
                    <stop stop-color={colors.lightBall0} />
                    <stop offset="0.46" stop-color={colors.lightBall1} />
                    <stop offset="0.841346" stop-color={colors.primary} />
                    <stop
                        offset="1"
                        stop-color={colors.orbEdge}
                        stop-opacity="0"
                    />
                </radialGradient>
                <linearGradient
                    id="aiAvatar-innerDark"
                    x1="374.569"
                    y1="426.113"
                    x2="359.749"
                    y2="510.076"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop stop-color={colors.innerDark0} />
                    <stop offset="1" stop-color={colors.innerDark1} />
                </linearGradient>
                <radialGradient
                    id="aiAvatar-innerLight"
                    cx="0"
                    cy="0"
                    r="1"
                    gradientUnits="userSpaceOnUse"
                    gradientTransform="translate(370.295 370.295) scale(214.897 214.896)"
                >
                    <stop stop-color={colors.innerLight0} />
                    <stop offset="0.19" stop-color={colors.innerLight1} />
                    <stop offset="0.4" stop-color={colors.innerLight2} />
                    <stop offset="0.63" stop-color={colors.innerLight3} />
                    <stop offset="0.86" stop-color={colors.innerLight4} />
                    <stop offset="1" stop-color={colors.innerLight5} />
                </radialGradient>
                <linearGradient
                    id="aiAvatar-outline"
                    x1="255.433"
                    y1="574.841"
                    x2="476.838"
                    y2="180.544"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop stop-color={colors.accent} />
                    <stop offset="0.22" stop-color={colors.primary} />
                    <stop offset="0.71" stop-color={colors.primary} />
                    <stop offset="1" stop-color={colors.accent} />
                </linearGradient>
                <linearGradient
                    id="aiAvatar-darkerFace"
                    x1="255.433"
                    y1="574.842"
                    x2="476.838"
                    y2="180.545"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop stop-color={colors.accent} />
                    <stop offset="0.22" stop-color={colors.primary} />
                    <stop offset="0.71" stop-color={colors.primary} />
                    <stop offset="1" stop-color={colors.accent} />
                </linearGradient>
                <radialGradient
                    id="aiAvatar-shine"
                    cx="0"
                    cy="0"
                    r="1"
                    gradientUnits="userSpaceOnUse"
                    gradientTransform="translate(370.295 366.942) scale(214.897 214.896)"
                >
                    <stop stop-color={colors.black} />
                    <stop offset="0.38" stop-color={colors.shine1} />
                    <stop offset="0.52" stop-color={colors.shine2} />
                    <stop offset="0.61" stop-color={colors.shine3} />
                    <stop offset="0.69" stop-color={colors.shine4} />
                    <stop offset="0.76" stop-color={colors.shine5} />
                    <stop offset="0.82" stop-color={colors.shine6} />
                    <stop offset="0.87" stop-color={colors.shine7} />
                    <stop offset="0.92" stop-color={colors.shine8} />
                    <stop offset="0.97" stop-color={colors.shine9} />
                    <stop offset="1" stop-color={colors.primary} />
                </radialGradient>
                <linearGradient
                    id="aiAvatar-reflectLighten"
                    x1="217.788"
                    y1="524.037"
                    x2="367.383"
                    y2="373.325"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop stop-color={colors.accent} />
                    <stop offset="1" stop-color={colors.primary} />
                </linearGradient>
                <linearGradient
                    id="aiAvatar-reflectScreen"
                    x1="155.391"
                    y1="400.636"
                    x2="524.935"
                    y2="400.636"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop stop-color={colors.accent} />
                    <stop offset="0.42" stop-color={colors.accent} />
                    <stop offset="1" stop-color={colors.white} />
                </linearGradient>
                <linearGradient
                    id="aiAvatar-glowBig"
                    x1="447.206"
                    y1="194.885"
                    x2="364.841"
                    y2="404.54"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop stop-color={colors.accent} />
                    <stop offset="1" stop-color={colors.black} />
                </linearGradient>
                <radialGradient
                    id="aiAvatar-glowSphere"
                    cx="0"
                    cy="0"
                    r="1"
                    gradientUnits="userSpaceOnUse"
                    gradientTransform="translate(464.749 270.756) scale(87.347 87.3469)"
                >
                    <stop stop-color={colors.white} />
                    <stop offset="0.42" stop-color={colors.greyMid} />
                    <stop offset="0.82" stop-color={colors.greyDark} />
                    <stop offset="1" stop-color={colors.black} />
                </radialGradient>
                <radialGradient
                    id="aiAvatar-glowHighlight"
                    cx="0"
                    cy="0"
                    r="1"
                    gradientUnits="userSpaceOnUse"
                    gradientTransform="matrix(52.5126 5.16603 17.3645 49.827 480.772 232.852)"
                >
                    <stop stop-color={colors.white} />
                    <stop offset="0.42" stop-color={colors.greyMid} />
                    <stop offset="0.82" stop-color={colors.greyDark} />
                    <stop offset="1" stop-color={colors.black} />
                </radialGradient>
                <linearGradient
                    id="aiAvatar-minimal"
                    x1="206.205"
                    y1="172.039"
                    x2="514.924"
                    y2="520.821"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0" stop-color={colors.accent} />
                    <stop offset="0.45" stop-color={colors.primary} />
                    <stop offset="0.55" stop-color={colors.primary} />
                    <stop offset="1" stop-color={colors.orbEdge} />
                </linearGradient>
            </defs>
        );
    }

    private getTranslation = (key: string) => {
        return translate.get(key, this.language);
    };
}
