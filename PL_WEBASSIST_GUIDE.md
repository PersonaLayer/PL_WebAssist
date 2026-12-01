# PL_WebAssist guide

This guide describes the side panel and how an adaptation is made. Setup is covered in [INSTALLATION.md](INSTALLATION.md), and privacy and known limitations in the [README](README.md).

## Side panel controls

| Control | What it does |
|---|---|
| API Configuration | Save Key and Test Key for the OpenRouter key, the Model list (with Refresh), and Apply Changes, which adapts the current page again |
| Use Chrome Built-in Nano (Experimental) | Changes only the side panel. Requests still go through OpenRouter |
| Select UX Profile | Choose one of the 45 personas, grouped by category |
| Custom Instructions Mode | Type your own instructions and click Apply. The microphone button is disabled |
| Enable Adaptation | Adapts the current page and every page that finishes loading afterwards |
| Show Evaluation | Shows the metrics and report from Analyze Page |
| Enable LLM Logging | Writes a summary of each request and the model's response to the console |
| Analyze Page | Asks the model to score the page and write a report, without changing the page |
| Export Report | Saves the displayed metrics and adaptations as a JSON file |

The footer shows an estimated cost, which counts only Analyze Page requests, and the time of the last analysis.

The toolbar popup offers **Open Side Panel**, the **Enable Adaptations** and **Show Evaluation** switches and **Configure** for the API key. Its **Quick Toggle** sends only the persona's id, so apply personas from the side panel.

## How an adaptation is made

1. The content script (`content/content.js`) reads the page's HTML and sends it, with the selected persona, to the background worker.
2. The background worker (`background/background.js`) captures the visible tab as a PNG and calls OpenRouter through `lib/llm-client.js`. The request contains the screenshot, the page address, the first 2,000 characters of the HTML and the persona's name, category, description and recommended actions, or your custom instructions. The temperature is 0.1 and the answer is limited to 1,500 tokens.
3. The model answers with JSON that holds `css`, `css_purpose`, `js` and `js_purpose`.
4. The content script puts the CSS into a `<style id="ux-adapter-styles">` element. The background worker runs the JavaScript in the page's main world with `chrome.scripting.executeScript`.
5. The side panel lists the applied CSS and JavaScript with the model's description of each.

While Enable Adaptation is on, the background worker repeats these steps for every page that finishes loading.

**Analyze Page** makes two requests. The first asks for scores such as accessibility and visual complexity (0 to 100), based on the screenshot and the first 3,000 characters of the HTML. The second asks for a report on the page for the selected persona, including a WCAG compliance estimate. All values are estimates by the model.

## Personas

`assets/ux-profiles.json` holds the 45 personas. The extension uses the fields `id`, `name`, `category`, `description` and `recommended_actions`. The other fields are descriptive metadata. To add a persona, add an object with a unique `id` and reload the extension.

To cite PersonaLayer, please use the dissertation (see the [README](README.md#citation)).
