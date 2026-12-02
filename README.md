# PL_WebAssist

PL_WebAssist is the Chrome extension of the [PersonaLayer](https://github.com/PersonaLayer) project. It asks a large language model (LLM), through [OpenRouter](https://openrouter.ai), to write CSS and JavaScript that adapt the page you are viewing to a UX persona, and then injects that code into the page. You can choose one of 45 personas or describe your needs in your own words.

The extension is a research prototype. It is not on the Chrome Web Store, so you load it from a local copy of this repository. The companion benchmarking tool is [PL_WebEval](https://github.com/PersonaLayer/PL_WebEval).

Project website: [personalayer.org](https://personalayer.org/)

## What it does

- **Persona adaptation.** You pick a persona in the side panel (the panel calls them UX profiles). The extension captures the visible part of the tab and sends it to the model together with the page address, the first 2,000 characters of the page's HTML and the persona's description. It then injects the CSS and JavaScript that the model returns.
- **Custom instructions.** Instead of a persona you can type what you need, for example "larger text and more space between lines", and the page is adapted to that.
- **Automatic adaptation.** While **Enable Adaptation** is on, every page that finishes loading is adapted in the same way. Each page load is a new model request.
- **Page analysis.** With **Show Evaluation** on, **Analyze Page** asks the model to score the current page (accessibility, WCAG compliance, visual complexity) and to write a short report, without changing the page. **Export Report** saves the displayed values as a JSON file.

All scores are estimates made by the model, not the output of an accessibility checker.

## Install

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome (version 116 or later).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select this folder, the one that contains `manifest.json`.
5. The extension appears as **PersonaLayer Web Assistant**. Pin it from the puzzle-piece menu if you want quick access.

After you change any file, click the reload icon on the extension's card in `chrome://extensions`.

## OpenRouter API key

1. Create a key at [openrouter.ai](https://openrouter.ai). Keys start with `sk-or-`, and requests are billed to your OpenRouter account.
2. Click the extension's toolbar icon and choose **Open Side Panel** in the popup.
3. Paste the key under **API Configuration** and click **Save Key**. **Test Key** sends one short request to `openai/gpt-4o-mini` to check that the key works.

The key is kept in Chrome sync storage (`chrome.storage.sync`) as plain text, together with the extension's other settings. If Chrome sync is turned on, Chrome copies it to your other signed-in browsers.

## Privacy

Every adaptation and every analysis sends a screenshot of the visible part of the tab, the page address and the start of the page's HTML (2,000 characters, or 3,000 for the scoring step of Analyze Page) to OpenRouter, which forwards them to the provider of the model you selected. Anything on screen can end up in that screenshot, including names, messages and account details. The screenshot always shows the tab you are looking at, even when the request is for a page that is loading in another tab.

**Do not use the extension on pages that show private data.** Adaptation runs automatically on every page you load, in any tab, while Enable Adaptation is on, so turn it off before you visit such pages.

The extension has no server or analytics of its own.

## Personas and custom instructions

- **Persona.** Choose one in **Select UX Profile**, where the 45 personas are grouped by category. If **Enable Adaptation** is on, the page is adapted straight away. Otherwise switch it on.
- **Custom instructions.** Switch on **Custom Instructions Mode**, type your instructions and click **Apply**. Apply also switches on adaptation. While this mode is on, the persona list stays on your instructions and Analyze Page is not available. The instructions are saved in Chrome sync storage.
- **Apply Changes** generates a new adaptation for the current page, for example after you change the model.
- Switching **Enable Adaptation** off removes the injected CSS. Changes made by injected JavaScript stay until you reload the page.

## Model

The default model is `openai/gpt-4o`, set in `lib/llm-client.js` and `sidepanel/sidepanel.js`. Once a key is saved, the **Model** list is filled from OpenRouter's list of models, and your choice is saved. Pick a model that accepts images, because every request includes a screenshot. After you save a new key, select the model again, since the background worker goes back to `openai/gpt-4o` when the key changes.

## Known limitations

- Generated code is injected without review. Results differ between models and between runs, and an adaptation can break a page's layout or functions. Responses are limited to 1,500 tokens, so long ones can be cut off.
- The model sees only the visible part of the tab and the first 2,000 characters of the HTML, which on many sites is part of the `<head>`. A page that finishes loading in a background tab is adapted from a screenshot of the tab you are looking at.
- Injected JavaScript runs in the page's own context. Sites with a strict Content Security Policy can block it, and then only the CSS applies.
- `content/content.css` is added to every page while the extension is enabled, even when adaptation is off. It draws a blue focus outline and sets a minimum width and height of 44 px on links, buttons and form fields, which can change page layouts.
- While the side panel is open, loading a new page can trigger two adaptation requests, one from the background worker and one from the panel.
- The cost shown in the side panel is a rough estimate. It uses a small built-in price table, counts only Analyze Page requests and leaves out adaptations. The prices in the Model list are OpenRouter's per-token prices, although the label says per 1K tokens. Check your real usage on openrouter.ai.
- The **Use Chrome Built-in Nano (Experimental)** switch only changes the side panel, because adaptation and analysis requests always go through OpenRouter. The microphone button for voice input is disabled.
- In the toolbar popup, **Quick Toggle** sends only the persona's id, without its description, and the **Help** link points to a placeholder address. Use the side panel instead.
- Chrome's own pages (`chrome://`) and the Chrome Web Store cannot be adapted.

## Files

```
manifest.json             Manifest V3 configuration
background/background.js  service worker (OpenRouter calls, screenshots, automatic adaptation)
content/content.js        injects the generated CSS and JavaScript into the page
content/content.css       base styles added to every page
sidepanel/                main interface
popup/                    toolbar popup
lib/llm-client.js         OpenRouter client and prompts
assets/ux-profiles.json   the 45 personas
```

More detail is in [INSTALLATION.md](INSTALLATION.md), [QUICK_START.md](QUICK_START.md), [PL_WEBASSIST_GUIDE.md](PL_WEBASSIST_GUIDE.md) and [TROUBLESHOOTING.md](TROUBLESHOOTING.md).

## License

Apache License 2.0. See [LICENSE](LICENSE).

## Citation

To cite PersonaLayer, please use the [dissertation](https://hanyang.dcollection.net/srch/srchDetail/200001007231?localeParam=en).

```bibtex
@phdthesis{aksu2026dissertation,
  author = {Aksu, Emirhan},
  title  = {The Use of Artificial Intelligence in Web Interface Evaluation and Adaptation for Personalized Web Experiences},
  school = {Hanyang University},
  year   = {2026},
  url    = {https://hanyang.dcollection.net/srch/srchDetail/200001007231}
}
```
