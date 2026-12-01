# Quick start

1. **Load the extension.** In `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and select this folder.
2. **Get a key.** Create an OpenRouter API key at [openrouter.ai](https://openrouter.ai).
3. **Save the key.** Click the toolbar icon, choose **Open Side Panel**, paste the key and click **Save Key**.
4. **Open a public page.** Use an ordinary website that shows no private data.
5. **Pick a persona.** Choose one in **Select UX Profile** and switch on **Enable Adaptation**. The page changes when the model's answer arrives, which takes longer with larger models and longer pages.
6. **Try your own words.** Switch on **Custom Instructions Mode**, type what you need, for example "dark background with large yellow text", and click **Apply**.
7. **Stop.** Switch **Enable Adaptation** off. This removes the injected CSS. Reload the page to undo changes made by JavaScript.

## Good to know

- Each adapted page is a paid request to OpenRouter. The default model is `openai/gpt-4o`.
- While **Enable Adaptation** is on, every page you load, in any tab, is sent to the model as a screenshot of the visible tab, the page address and the start of its HTML. Turn it off before you open pages with private data.
- **Analyze Page** shows results only when **Show Evaluation** is on, and it is not available in Custom Instructions Mode.
- Use the side panel to apply personas. The popup's **Quick Toggle** sends only the persona's id.
- Chrome's own pages (`chrome://`) and the Chrome Web Store cannot be adapted.

See the [README](README.md) for the full list of known limitations.
