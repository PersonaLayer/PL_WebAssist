# Troubleshooting

## The extension does not load

- Make sure you selected the folder that contains `manifest.json`.
- If the extension's card in `chrome://extensions` shows **Errors**, click it to see the message.

## "No API key configured"

- Save the key again in the side panel. It must start with `sk-or-`.
- Try again after a moment. The background worker loads the key from storage when Chrome starts it.
- If the error stays, click the reload icon on the extension's card and reopen the side panel.

## Nothing changes on the page

- Check that a persona is selected and **Enable Adaptation** is on.
- Read the status line at the top of the side panel and the **Applied Adaptations** list, which show errors.
- Make sure the selected model accepts images. Text-only models return an error.
- Check that your OpenRouter account has credit.
- Chrome's own pages (`chrome://`) and the Chrome Web Store cannot be adapted.
- Some sites block injected JavaScript. On those sites only the CSS applies.
- Reload the page and click **Apply Changes**.

## Analyze Page shows nothing

- Switch on **Show Evaluation** before you click **Analyze Page**. Results are not shown otherwise.
- Analyze Page is not available in Custom Instructions Mode.

## Pages look different even with adaptation off

`content/content.css` is added to every page while the extension is enabled. It sets a blue focus outline and a minimum width and height of 44 px on links, buttons and form fields. Turn the extension off in `chrome://extensions` when you are not using it.

## Seeing what is sent and received

Switch on **Enable LLM Logging** in the side panel. A summary of each request (persona, page address, HTML and screenshot sizes) and the model's response are then written to the page's console (F12) and to the service worker console. To open the service worker console, go to `chrome://extensions` and click **service worker** next to "Inspect views" on the extension's card.

The logging switch is not saved. Chrome stops the background worker when it is idle, which turns logging off again, so switch it off and on if the logs stop.

## Resetting the extension

To remove the saved key and all settings, open the service worker console as described above and run

```js
chrome.storage.sync.clear();
```

Then save your key again.

## Reporting a problem

Include your Chrome version, the persona or instructions you used, the model, the page address if the page is public, and any errors from the console.
