# Facebook Multi-Account Manager

A browser extension for managing up to 100 Facebook accounts with automated tasks. Features human-like behavior simulation, photo management with account-specific delegation, and post variations.

## Features

### Account Management
- Store and manage up to 100 Facebook accounts
- CSV import/export for bulk account management
- Account status tracking (idle, active, error)
- Proxy support per account

### Task Automation
- **Like posts**: Automated post liking
- **Create posts**: With spintax support and photo attachments
- **Comment**: Automated commenting with variations
- **Write reviews**: Star ratings and review text
- **Edit profiles**: Bulk profile updates

### Photo Management
- **Photo Pool**: Upload and store photos in IndexedDB (up to 50MB)
- **Photo Delegation**: Assign specific photos to specific accounts
- **Account-Specific Photos**: Each account posts only its delegated photos
- **Photo Strategies**: Specific selection, random selection, or all photos
- **Compression**: Automatic photo compression before storage
- **Thumbnails**: Generated for quick preview

### Post Variations
- Create multiple post variations with different text and photos
- Automatic variation cycling across accounts
- Preview variations before posting
- Up to 50 variations per task

### Human-like Behavior
- Randomized delays and typing simulation
- Mouse movement and scrolling
- Variable action timing
- Realistic click patterns

### Modern UI
- Clean, modern interface
- Activity logging
- Real-time progress tracking
- Persistent window mode for photo uploads

## Installation

### Chrome/Edge

1. Open `chrome://extensions/` (or `edge://extensions/`)
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select the extension folder
5. Click the extension icon and select "Open side panel"

### Firefox

1. Open `about:debugging#/runtime/this-firefox`
2. Click "Load Temporary Add-on"
3. Select the `manifest.json` file
4. Note: Firefox support for side panels is limited, you may need to use the popup version

## Usage

### Adding Accounts

1. Navigate to "Accounts" page
2. Click "Add Account" button
3. Enter email/phone and password
4. Optionally add proxy and notes
5. Click "Save"

### Importing Accounts (CSV)

Create a CSV file with format:
```csv
email,password,proxy,notes
user1@example.com,pass123,http://proxy1.com:8080,Account 1
user2@example.com,pass456,,Account 2
```

Click "Import CSV" and select your file.

### Photo Management

#### Uploading Photos

**Method 1: Open in Window (Recommended)**
1. Go to Tasks page
2. Click "Open in Window" (purple button)
3. In the new window, click "Upload Photos"
4. Select photos (max 10MB each, 100 photos max)
5. Photos are compressed and stored in IndexedDB

**Method 2: Quick Upload**
1. Click "Upload Photos" (popup closes)
2. Select photos in file dialog
3. Reopen extension to see uploaded photos

**Note**: Browser popups close when file dialogs open. Use "Open in Window" for the best experience.

#### Delegating Photos to Accounts

Each photo can be assigned to specific accounts:

1. Hover over a photo in the Photo Pool
2. Click "Delegate" button
3. Choose delegation type:
   - **All accounts**: Photo available to everyone (default)
   - **Specific accounts**: Select which accounts can use this photo
4. If specific, check the accounts that should use this photo
5. Click "Save"

**Example**: 
- Photo 1 → Account A only
- Photo 2 → Account B only
- Photo 3 → Accounts A & B
- Photo 4 → All accounts

When running a task:
- Account A uses Photos 1, 3, 4
- Account B uses Photos 2, 3, 4
- Account C uses Photo 4 only

#### Photo Strategies

When creating posts, choose a photo strategy:

- **No photos**: Text-only posts
- **Specific photos**: Select exact photos from pool (respects delegation)
- **Random selection**: Randomly pick N photos per account (respects delegation)
- **All photos**: Use all photos from pool (respects delegation)

### Post Variations

Create multiple variations of a post with different text and photos:

1. Enable "Post Variations" in task configuration
2. Click "Add Variation"
3. Enter text for each variation
4. Select photos for each variation (max 10 per variation)
5. Preview variations before running
6. System cycles through variations across accounts

**Example**:
- Variation 1: "Check out our new product!" + Photos 1, 2
- Variation 2: "Amazing deals today!" + Photos 3, 4
- Account A posts Variation 1, Account B posts Variation 2, etc.

### Running Tasks

1. Select accounts by checking boxes
2. Choose task type from dropdown
3. Configure task parameters
4. For posts: configure photos and/or variations
5. Click "Run Task"
6. Monitor progress in Active Sessions and Logs

### Task Types

**Like Posts**
- Enter post URL
- Specify number of likes per account

**Create Post**
- Enter post content
- Use spintax: `{Hello|Hi|Hey} everyone!`
- Configure photo strategy
- Or use post variations

**Comment**
- Enter post URL
- Enter comment text
- Use spintax for unique comments

**Write Review**
- Enter page URL
- Select star rating (1-5)
- Enter review text

**Edit Profile**
- Specify fields to update
- Enter new values

## Settings

- **Action Delay**: Base delay between actions (seconds)
- **Delay Variance**: Random variance added to delays (±seconds)
- **Max Concurrent Tabs**: Number of accounts to run simultaneously (1-10)
- **Human-like Behavior**: Enable realistic typing, mouse movements, scrolling
- **Proxy Rotation**: Enable proxy support (requires proxy configuration)

## Photo Delegation Use Cases

### Multiple Brands
Manage different brands with separate photo sets:
- Brand A photos → Brand A accounts
- Brand B photos → Brand B accounts
- Generic photos → All accounts

### Regional Content
Target different regions with appropriate content:
- US-specific photos → US accounts
- EU-specific photos → EU accounts
- Global photos → All accounts

### Product Lines
Separate products across accounts:
- Product A photos → Account 1
- Product B photos → Account 2
- Product C photos → Account 3

### A/B Testing
Test different photo styles:
- Style A photos → Accounts 1-5
- Style B photos → Accounts 6-10
- Compare performance

### Testing Workflow
Test new content before full rollout:
1. Upload new photos
2. Delegate to 2 test accounts only
3. Run task and verify
4. Change delegation to "All accounts"
5. Run full campaign

## Human-like Behavior Features

- Random typing speed (50-200ms per character)
- Occasional thinking pauses while typing
- Mouse movement simulation before clicks
- Random scrolling
- Variable delays between actions
- Realistic click patterns

## Security & Privacy

- All account data stored locally in browser storage
- Passwords stored in plain text (consider encrypting in production)
- No data sent to external servers
- Use at your own risk - violating Facebook ToS may result in account bans

## CSV Format

```csv
email,password,proxy,notes
account1@email.com,password123,http://proxy1.com:8080,Main account
account2@email.com,password456,,Backup account
```

## Tips for Avoiding Detection

1. Use residential proxies (one per account)
2. Enable human-like behavior
3. Use reasonable delays (3-5 seconds minimum)
4. Don't run too many accounts at once (max 5 concurrent recommended)
5. Vary your post content with spintax and variations
6. Use different photos per account via delegation
7. Warm up new accounts gradually
8. Don't perform the same action repeatedly
9. Rotate photo content regularly
10. Use post variations for natural diversity

## Limitations

- Maximum 100 accounts
- Maximum 10 concurrent tabs (recommended: 5)
- Maximum 100 photos in pool
- Maximum 50MB photo storage
- Maximum 10MB per photo
- Maximum 50 variations per task
- Maximum 10 photos per variation
- Browser popups close on file dialog (use "Open in Window")
- Facebook's UI changes may break selectors

## Troubleshooting

### Photos Don't Appear After Upload

**Solution 1**: Wait a few seconds for IndexedDB to load
**Solution 2**: Close and reopen the extension
**Solution 3**: Use "Open in Window" for more stable uploads

### Extension Closes When Uploading Photos

**Cause**: Browser security feature - popups close on file dialogs
**Solution**: Use the "Open in Window" button (purple) for persistent window

### Photos Not Showing for Account

**Check**: Photo delegation settings
**Fix**: Ensure photo is delegated to that account or set to "All accounts"

### Upload Fails

**Check**: Photo size (max 10MB each)
**Fix**: Compress photos before uploading or upload in smaller batches (20-30)

### Database Errors

**Solution**: Close and reopen extension to reinitialize IndexedDB

## Development

### File Structure

```
├── manifest.json                 # Extension configuration
├── sidebar.html                  # Main UI
├── styles.css                    # Styling
├── background.js                 # Background service worker
├── content.js                    # Content script (Facebook automation)
├── js/
│   ├── app.js                   # Main application logic
│   ├── accounts.js              # Account management
│   ├── tasks.js                 # Task execution and photo management
│   ├── settings.js              # Settings management
│   ├── logs.js                  # Activity logging
│   ├── photo-manager.js         # IndexedDB photo storage
│   └── variation-engine.js      # Post variation logic
├── pages/
│   ├── accounts.html            # Accounts page
│   ├── tasks.html               # Tasks page
│   ├── settings.html            # Settings page
│   └── logs.html                # Logs page
├── content-scripts/
│   └── privacy-controller.js    # Privacy controls
└── icons/                        # Extension icons
```

### Key Components

**PhotoManager** (`js/photo-manager.js`)
- IndexedDB storage for photos
- Photo compression and thumbnail generation
- Photo delegation management
- Methods: `uploadPhotos()`, `getPhotosForAccount()`, `updatePhotoDelegation()`

**VariationEngine** (`js/variation-engine.js`)
- Post variation creation and management
- Variation preview generation
- Cycling logic for account assignment

**Task System** (`js/tasks.js`)
- Photo pool rendering and management
- Photo delegation UI
- Photo assignment with delegation filtering
- Task execution with photo strategies

### Customization

- Modify selectors in `content.js` if Facebook changes their UI
- Adjust timing in `HumanBehavior` object for different behavior patterns
- Add new task types by extending the switch statement in `executeTask()`
- Customize photo compression settings in `PhotoManager.compressPhoto()`
- Adjust storage limits in photo validation

## Disclaimer

This tool is for educational purposes. Automating Facebook may violate their Terms of Service. Use responsibly and at your own risk. The authors are not responsible for any account bans or legal issues.

## License

MIT License - Use at your own risk


## Technical Details

### Photo Storage

Photos are stored in IndexedDB with the following structure:

```javascript
{
  id: string,                    // Unique identifier
  filename: string,              // Original filename
  data: string,                  // Base64 encoded image
  mimeType: string,              // Image MIME type
  size: number,                  // Size in bytes (after compression)
  uploadedAt: number,            // Timestamp
  thumbnail: string,             // Base64 thumbnail (200x200)
  delegatedAccounts: string[]    // Array of account IDs (empty = all accounts)
}
```

### Photo Delegation Logic

When assigning photos to accounts:

1. System calls `getPhotosForAccount(accountId)`
2. Filters photos where:
   - `delegatedAccounts` is empty (available to all), OR
   - `delegatedAccounts` includes the account ID
3. Applies photo strategy (specific, random, all)
4. Returns account-specific photo assignments

### Data Persistence

- **Accounts & Settings**: Chrome storage API (`chrome.storage.local`)
- **Photos**: IndexedDB (`FacebookAutomationDB`)
- **Logs**: In-memory (cleared on extension restart)

### Browser Compatibility

- **Chrome/Edge**: Full support
- **Firefox**: Limited (sidebar_action not fully supported)
- **Brave**: Same as Chrome

## Version History

### v1.1.0 - Photo Delegation & Management
- Added photo pool with IndexedDB storage
- Implemented photo delegation to specific accounts
- Added "Open in Window" for stable photo uploads
- Created post variations with photo support
- Added photo compression and thumbnails
- Implemented account-specific photo filtering

### v1.0.0 - Initial Release
- Account management (up to 100 accounts)
- Basic task automation (like, post, comment, review, profile)
- Human-like behavior simulation
- CSV import/export
- Activity logging

## FAQ

**Q: Can each account post different photos?**
A: Yes! Use photo delegation to assign specific photos to specific accounts. Each account will only use its delegated photos.

**Q: Why does the extension close when I click Upload Photos?**
A: Browser security feature. Use the "Open in Window" button for a persistent window that won't close.

**Q: How many photos can I upload?**
A: Up to 100 photos, max 10MB each, total 50MB storage.

**Q: Do photos persist after closing the browser?**
A: Yes, photos are stored in IndexedDB and persist across sessions.

**Q: Can I share some photos across all accounts?**
A: Yes, leave those photos set to "All accounts" (default) or delegate to multiple accounts.

**Q: How do I backup my photos?**
A: Photos are in IndexedDB. Use browser DevTools → Application → IndexedDB → FacebookAutomationDB to export.

**Q: Can I use variations with photo delegation?**
A: Yes! Variations respect photo delegation. Each account only uses photos delegated to it.

**Q: What happens if I delete an account that has delegated photos?**
A: Photos remain in the pool with the old account ID in delegation. They won't be used by the deleted account.

## Support

For issues, questions, or feature requests:
1. Check the Troubleshooting section above
2. Review the documentation in this README
3. Check browser console (F12) for error messages
4. Verify IndexedDB in DevTools → Application → IndexedDB

## Developer

**Kelvin Tembi**
- Portfolio: [https://tembikelvin.github.io/](https://tembikelvin.github.io/)
- GitHub: [@tembikelvin](https://github.com/tembikelvin)
- Repository: [Facebook Automator Addon](https://github.com/tembikelvin/Facebook-automator-addon)

## Credits

Built with:
- IndexedDB for photo storage
- Chrome Extension APIs
- Modern JavaScript (ES6+)
- CSS3 for styling
