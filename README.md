
<div align="center">
  <a href="https://github.com/acefdeveloper/PersonaLayer/stargazers"><img src="https://img.shields.io/github/stars/acefdeveloper/PersonaLayer?color=00d9ff&style=for-the-badge&logo=star&logoColor=white&labelColor=1a1a2e" alt="Stars"/></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-4ecdc4?style=for-the-badge&logo=opensourceinitiative&logoColor=white&labelColor=1a1a2e" alt="License"/></a>
  <a href="#"><img src="https://img.shields.io/badge/Chrome_Extension-Coming_Soon-0EA5E9?style=for-the-badge&logo=googlechrome&logoColor=white&labelColor=1a1a2e" alt="Chrome Web Store"/></a>
</div>

<!-- <img src="https://readme-typing-svg.herokuapp.com?font=Russo+One&size=28&duration=2000&pause=800&color=06B6D4&background=00000000&center=true&vCenter=true&width=800&height=50&lines=%E2%9A%A1+ACCESSIBILITY+ADAPTER+%E2%9A%A1" alt="Tech Subtitle" style="margin-top: 5px; filter: drop-shadow(0 0 12px #06B6D4) drop-shadow(0 0 24px rgba(6,182,212,0.4));"/> -->

<div align="center">
  <div style="width: 100%; height: 2px; margin: 20px 0; background: linear-gradient(90deg, transparent, #00d9ff, transparent);"></div>
</div>

<div align="center">
  <a href="#installation" style="text-decoration: none;">
    <img src="https://img.shields.io/badge/Quick%20Start-Get%20Started%20Now-00d9ff?style=for-the-badge&logo=rocket&logoColor=white&labelColor=1a1a2e">
  </a>
</div>

</div>

---

# PL_WebAssist: UX Accessibility Adapter Chrome Extension


[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Chrome Web Store](https://img.shields.io/badge/Chrome_Extension-Coming_Soon-blue?logo=googlechrome)](#)
[![GitHub stars](https://img.shields.io/github/stars/acefdeveloper/PersonaLayer?style=social)](https://github.com/acefdeveloper/PersonaLayer/stargazers)
[![GitHub issues](https://img.shields.io/github/issues/acefdeveloper/PersonaLayer)](https://github.com/acefdeveloper/PersonaLayer/issues)
[![GitHub forks](https://img.shields.io/github/forks/acefdeveloper/PersonaLayer?style=social)](https://github.com/acefdeveloper/PersonaLayer/network/members)
[![Last Commit](https://img.shields.io/github/last-commit/acefdeveloper/PersonaLayer)](https://github.com/acefdeveloper/PersonaLayer/commits/main)
[![Contributors](https://img.shields.io/github/contributors/acefdeveloper/PersonaLayer)](https://github.com/acefdeveloper/PersonaLayer/graphs/contributors)


AI-powered web accessibility adapter that personalizes websites based on UX profiles.


## 📄 Research Paper

This tool is part of the following research work:  

**“title”**  
[arXiv:xxx](xxx)  

---

## 👩‍💻 Authors

- First Author (University / Lab) – 
- Second Author (University / Lab) – 
- Third Author (University / Lab) – 

## 📚 Citation

If you use this software in your research, please cite the paper:

```bibtex
@article{xxxxx,
  title={xxx},
  author={First Author and Second Author and Third Author},
  journal={arXiv preprint arXiv:xxx.xxx},
  year={2025}
}
```
## Features

- **15+ UX Profiles**: Support for various accessibility needs including low vision, color blindness, motion sensitivity, reading disorders, and more
- **Real-time Adaptations**: Instantly apply CSS and JavaScript modifications to improve accessibility
- **AI-Powered Analysis**: Uses OpenRouter API with GPT-4 to analyze pages and generate custom adaptations
- **Side Panel Interface**: Easy-to-use control panel for selecting profiles and viewing metrics
- **Evaluation & Reporting**: Comprehensive accessibility scoring and improvement tracking
- **Cost Tracking**: Monitor API usage and costs

## Installation

### From Source

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the `chrome-extension` folder
5. The extension will appear in your extensions list

### Setup

1. Click the extension icon in the toolbar
2. Click "Configure" to set up your OpenRouter API key
3. Get an API key from [openrouter.ai](https://openrouter.ai)
4. Enter your API key and save

## Usage

### Quick Start

1. Click the extension icon and select "Open Side Panel"
2. Choose a UX profile from the dropdown
3. Enable "Enable Adaptation" toggle
4. Click "Analyze Page" to apply AI-generated adaptations

### UX Profiles Available

#### 🔍 Visual Accessibility
- **Low Vision**: Magnification, bold fonts, enhanced focus indicators
- **Color Blindness**: Color-safe palettes, patterns, labels
- **Dark Environment User**: Dark mode, reduced brightness
- **Photophobia**: Low-brightness themes, soft backgrounds

#### 🖱️ Motor & Navigation Support
- **Reduced Dexterity**: Large buttons, keyboard navigation
- **Touchscreen Optimization**: Touch-friendly interfaces

#### 🧠 Cognitive & Neurodivergent UX
- **High Cognitive Load Sensitivity**: Simplified layouts, progressive disclosure
- **Neurodivergent (Autism, ADHD)**: Predictable structure, no autoplay
- **Reading Disorders (Dyslexia)**: Dyslexia-friendly fonts, spacing
- **Motion Sensitivity**: Disabled animations and transitions
- **Attention/Anxiety Issues**: Reduced clutter, calming design

#### 🎯 Personalization-Oriented
- **Minimalist UX Seeker**: Clean, focused experience
- **Power User**: Keyboard shortcuts, advanced tools

#### 🧠 Behavioral & Emotional UX
- **Impatient User**: Fast loading, instant feedback
- **Anxious User**: Confirmation dialogs, undo options

## Technical Details

### Architecture

- **Manifest V3**: Modern Chrome extension architecture
- **Side Panel API**: Dedicated interface panel
- **Content Scripts**: Page analysis and adaptation injection
- **Background Service Worker**: LLM communication and coordination
- **OpenRouter Integration**: AI-powered adaptation generation

### File Structure

```
chrome-extension/
├── manifest.json              # Extension configuration
├── sidepanel/                 # Main interface
│   ├── sidepanel.html
│   ├── sidepanel.js
│   └── sidepanel.css
├── content/                   # Page injection
│   ├── content.js
│   └── content.css
├── background/                # Service worker
│   └── background.js
├── popup/                     # Quick access popup
│   ├── popup.html
│   ├── popup.js
│   └── popup.css
├── assets/                    # Resources
│   ├── icons/
│   └── ux-profiles.json
└── lib/                       # Shared libraries
    └── llm-client.js
```

### API Integration

The extension uses the OpenRouter API to access various LLM models:
- **Default Model**: GPT-4o-mini for cost efficiency
- **Analysis Types**: Bot detection, metrics analysis, adaptation generation, visual comparison
- **Cost Tracking**: Real-time monitoring of API usage costs

## Development

### Prerequisites

- Chrome browser (version 88+)
- OpenRouter API key
- Basic knowledge of JavaScript, HTML, CSS

### Local Development

1. Make changes to the source files
2. Go to `chrome://extensions/`
3. Click the refresh icon on the extension card
4. Test your changes

### Adding New UX Profiles

1. Edit `assets/ux-profiles.json`
2. Add profile with required fields:
   - `id`: Unique identifier
   - `name`: Display name
   - `category`: Group category
   - `description`: Brief description
   - `recommended_actions`: Suggested adaptations
   - `implementation_feasibility`: Difficulty level
   - `related_to_wcag`: WCAG compliance flag
   - `accessibility_category`: Classification

### Customizing Adaptations

The LLM generates adaptations based on:
- Selected UX profile
- Page screenshot analysis
- HTML structure analysis
- Accessibility best practices

You can modify the prompts in `lib/llm-client.js` to customize adaptation behavior.

## Privacy & Security

- **Local Processing**: All analysis happens locally or via secure API calls
- **No Data Collection**: Extension doesn't collect or store personal data
- **API Key Security**: Keys stored securely in Chrome's sync storage
- **Permissions**: Minimal required permissions for functionality

## Troubleshooting

### Common Issues

1. **Extension not working**: Check if API key is configured
2. **Adaptations not applying**: Ensure content scripts are loaded
3. **Side panel not opening**: Try refreshing the page
4. **High API costs**: Monitor usage in the popup stats

### Debug Mode

1. Open Chrome DevTools
2. Check Console for error messages
3. Inspect Network tab for API calls
4. Use Extension DevTools for background script debugging

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
- Check the troubleshooting section
- Review Chrome extension documentation
- Open an issue on the repository

## Changelog

### v1.0.0
- Initial release
- 15 UX profiles
- AI-powered adaptations
- Side panel interface
- Cost tracking
- Evaluation metrics

## 📊 Project & Contributor Stats

![Repo Stars](https://img.shields.io/github/stars/acefdeveloper/PersonaLayer?style=for-the-badge)
![Repo Forks](https://img.shields.io/github/forks/acefdeveloper/PersonaLayer?style=for-the-badge)
![Repo Issues](https://img.shields.io/github/issues/acefdeveloper/PersonaLayer?style=for-the-badge)
![Repo PRs](https://img.shields.io/github/issues-pr/acefdeveloper/PersonaLayer?style=for-the-badge)

## ⭐ Star History

<div align="center">

<a href="https://star-history.com/#acefdeveloper/PersonaLayer&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=acefdeveloper/PersonaLayer&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=acefdeveloper/PersonaLayer&type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=acefdeveloper/PersonaLayer&type=Date" style="border-radius: 15px; box-shadow: 0 0 30px rgba(0, 217, 255, 0.3);" />
  </picture>
</a>

</div>

<div align="center">
  <img src="https://visitor-badge.laobi.icu/badge?page_id=PersonaLayer.PL_WebAssist&style=for-the-badge&color=00d4ff" alt="Visitors">
</div>