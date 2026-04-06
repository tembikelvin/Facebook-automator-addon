# Quick Setup Guide

## Step 1: Add Icons

Create or download three icon files and place them in the `icons/` folder:
- `icon16.png` (16x16 pixels)
- `icon48.png` (48x48 pixels)
- `icon128.png` (128x128 pixels)

Quick placeholder: Create simple colored squares in any image editor.

## Step 2: Install Extension

### Chrome/Edge:
1. Open `chrome://extensions/`
2. Enable "Developer mode" (top right toggle)
3. Click "Load unpacked"
4. Select this folder
5. Done!

### Firefox:
1. Open `about:debugging#/runtime/this-firefox`
2. Click "Load Temporary Add-on"
3. Select `manifest.json`
4. Note: Temporary in Firefox (reloads on restart)

## Step 3: Open Sidebar

1. Click the extension icon in your browser toolbar
2. The sidebar should open automatically
3. If not, right-click the icon → "Open side panel"

## Step 4: Add Your First Account

1. Click "+ Add Account"
2. Enter email and password
3. Click Save
4. Your account appears in the list

## Step 5: Run Your First Task

1. Check the box next to your account
2. Select "Like Posts" from task dropdown
3. Enter a Facebook post URL
4. Click "Run Task"
5. Watch the magic happen!

## Troubleshooting

**Extension won't load:**
- Make sure all files are in the same folder
- Check that manifest.json is valid
- Add placeholder icons if missing

**Sidebar won't open:**
- Try right-clicking the extension icon
- Check browser console for errors (F12)

**Tasks not working:**
- Facebook may have changed their UI
- Check browser console for errors
- Selectors in content.js may need updating

**Login fails:**
- Check credentials are correct
- Facebook may require 2FA (not supported yet)
- Try logging in manually first

## Next Steps

- Import multiple accounts via CSV
- Adjust settings for your use case
- Test with 1-2 accounts before scaling
- Monitor activity logs for errors

## Support

This is a basic implementation. You may need to:
- Update selectors when Facebook changes UI
- Add error handling for edge cases
- Implement 2FA support
- Add more sophisticated anti-detection

Good luck! 🚀
