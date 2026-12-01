# Installation

## Requirements

- Google Chrome 116 or later
- An OpenRouter API key (starts with `sk-or-`), from [openrouter.ai](https://openrouter.ai). Requests are billed to your OpenRouter account.

## Load the extension

1. Download or clone this repository.
2. Go to `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select this folder, the one that contains `manifest.json`.
5. The extension appears as **PersonaLayer Web Assistant**. To pin it, open the puzzle-piece menu in the toolbar and click the pin next to it.

## First-time setup

1. Click the extension's toolbar icon and choose **Open Side Panel** in the popup.
2. Under **API Configuration**, paste your key and click **Save Key**. **Test Key** sends one short request to `openai/gpt-4o-mini` to check the key.
3. Choose a model in the **Model** list or keep the default, `openai/gpt-4o`. The model must accept images, because each request includes a screenshot.

The key can also be saved from the popup with **Configure**. Either way it is stored in Chrome sync storage as plain text.

Before you use the extension, read the [privacy note](README.md#privacy). While **Enable Adaptation** is on, every page you load is sent to the model.

## Updating

After you pull new code or edit a file, click the reload icon on the extension's card in `chrome://extensions`, then reload the tabs you want to adapt.

## Next steps

See [QUICK_START.md](QUICK_START.md) for a first run and [TROUBLESHOOTING.md](TROUBLESHOOTING.md) if something does not work.
