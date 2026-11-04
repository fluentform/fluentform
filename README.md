# Fluent Forms - Customizable Contact Forms, Survey, Quiz, & Conversational Form Builder

**Contributors:** techjewel, adreastrian, heera, pyrobd, hrdelwar, dhrupo, wpmanageninja  
**Tags:** contact form, wp forms, forms, form builder, custom form  
**Requires at least:** 4.5  
**Tested up to:** 7.0
**Requires PHP:** 7.4  
**Stable tag:** 6.2.15
**License:** GPLv2 or later  
**License URI:** https://www.gnu.org/licenses/gpl-2.0.html

Get a fast contact form plugin. Create advanced forms using drag and drop form builder with all smart features.

[Download Link](https://wordpress.org/plugins/fluentform/)
## Project Setup

To clone and set up the project, follow these steps:

1. **Clone the repository:**
```bash
git clone https://github.com/fluentform/fluentform.git
```

2. **Navigate into the project directory:**
```bash
cd fluentform
```

3. **Install dependencies:**
```bash
npm install
```

4. **Run the development server:**
```bash
npm run dev | watch
```

5. **For production build:**
```bash
npm run production
```

Make sure you have Node.js and npm installed on your machine before running these commands.

## Directory Structure
```
├── app
│   ├── Api         # PHP API Utility classes
│   ├── Functions   # Global functions
│   ├── Hooks       # Actions and filters handlers
│   ├── Http        # REST API routes, controllers, policies
│   ├── Models      # Database Models
│   ├── Modules     # Ajax & Old Modules Services
│   ├── Services    # Module Services
│   ├── Views       # PHP view files
│   └── App.php
│
├── assets          # CSS, JS, media files
├── boot            # Plugin boot files
├── config          # Plugin framework config 
├── database        # Database migration files
├── guten_block     # Gutenberg block files
├── resources       # Vue & Js resources
├── language        # Language translation files
├── vendor          # Composer dependencies
│
└── fluentform.php  # Plugin entry file
```

## Description

### Fluent Forms is an advanced and lightweight Contact Form Builder

**Fluent Forms** is the ultimate user-friendly, customizable **drag-and-drop WP contact form plugin** that offers you all the powerful features. It is a perfect **no-code form builder** for both beginners and advanced users.

Anything from a simple contact form to a more advanced payment, quiz, or calculator form, Fluent Forms can meet virtually all your needs.

### Powerful Features available in the Free Version

* Drag & drop builder
* Smart conditional logic
* Conversational form
* 25+ ready-to-use input fields
* Reusable form templates
* Adjustable multi-column form layout
* Spam protection using reCAPTCHA, hCaptcha & more
* Email notification
* Form scheduling & restriction
* Export/import forms
* Export entries in CSV/Excel/ODS/JSON format
* Filter entries
* Form Finder
* Form Edit history
* Undo/redo
* Role manager
* Form analytics
* Visual data report
* Set default value for input fields or populate from URL parameters
* Custom CSS & JS
* Fully responsive & accessible for users with special needs
* Migrate from WPForms, Contact Form 7, Gravity Forms, Ninja Forms & Caldera Forms

### Features available in the Pro version

* 55+ input fields
* Payment integration
* Numeric calculation
* Multi-step form
* Advanced form styler
* Quiz & survey module
* Inventory management
* Dynamic field
* Advanced search filter
* Import form entries
* Admin approval
* Conditional confirmation messages
* Double opt-in
* Advanced form validation
* Auto-delete entries
* Landing page
* Geo-location provider
* SMS notifications
* Conditional email routing
* User registration
* Advanced post/CPT creation
* Address autocomplete
* 60+ third-party integrations (and more via Zapier)

## Installation

This section describes how to install the plugin and get it working.

1. Upload the plugin files to the `/wp-content/plugins/fluentform` directory, or install the plugin through the WordPress plugins screen directly.
2. Activate the plugin through the 'Plugins' screen in WordPress
3. Use the `Fluent Forms` -> `Global Settings` screen to configure the plugin

## Frequently Asked Questions

### Do I need coding skill to use Fluent Forms?

No, you don't need any pre-requisite programming knowledge to build beautiful forms. With Powerful drag and drop features you can build any simple or complex form.

### Will Fluent Forms slow down my website?

Absolutely not. We build Fluent Forms very carefully and maintained WP standards as well as we only load styles / scripts in the pages where you will use the Fluent Forms. Fluent Forms is faster than any form builder plugin. Fluent Forms only load less than 30KB css and js combined.

### Can I use conditional logics when building a form?

Yes, with our powerful conditional logic panel you can build any type of complex forms. You can add one or multiple conditional logics to any field and it will work like a charm.

### Can I build multi-column forms?

Yes, you can use 2 column or 3 column containers and you can build forms.

### Can I export/Import the form submission data?

Yes, you can export your data in CSV, Excel, ODS, JSON format. You can also import in pro version.

## Contributing

Ran into a bug, or got an idea that would make Fluent Forms better? We want to hear about it.

- **Found a bug, or want to request a feature?** [Open an issue](https://github.com/fluentform/fluentform/issues/new) here, or drop a note on the [wordpress.org support forum](https://wordpress.org/support/plugin/fluentform/) — whichever's easier for you.
- **Want to send a fix?** PRs for small, focused fixes are genuinely welcome. If it's a bigger change, open an issue first and tell us what you're thinking — saves you from putting in the work before we've talked it through.
- A heads-up on how we work: this repo mirrors our internal dev process, so when we pick up your fix we might ship it as a commit on our side rather than clicking "merge" on GitHub. Either way, you'll be credited for it.
- Want to dig into the code first? [Developer docs](https://developers.fluentforms.com/), [user docs](https://wpmanageninja.com/docs/fluent-form/), and [fluentforms.com](https://fluentforms.com/) are all good starting points.
- Prefer to just chat with other users? Swing by our [Facebook community](https://www.facebook.com/groups/fluentforms/) or [community.wpmanageninja.com](https://community.wpmanageninja.com/).

## Changelog

= 6.2.17 (Date: November 02, 2026) =
- Fixes Turnstile sometimes not rendering
- Fixes Slack and Discord sometimes missing field data on multi-integration submissions
- Fixes Slack dropping a field answered with "0"
- Improves security of Mailchimp API key validation
- Fixes form re-import overwriting forms a manager can't access
- Fixes the dashboard widget showing stats from restricted forms
- Improves manager-permission security so access stays within their assigned forms
- Improves form-settings security so only recognized options are saved
- Improves global-settings security to keep internal data private
- Improves entry-view security so external images show as a link instead of loading
- Improves security of file matching during entry cleanup, avoiding unrelated files with similar names
- Improves email-attachment security so only files from their own entry are used
- Improves entry-deletion security to protect files still used by other entries
- Fixes the payment-success email not sending for some free orders
- Improves Range Slider security so product quantities accept only whole numbers within range
- Improves subscription security so fixed-amount coupon discounts always add up correctly
- Improves checkout security so the order total stays accurate if a paid item is removed
- Improves payment security so an amount rounding to zero can't be accepted

= 6.2.16 (Date: October 15, 2026) =
- Adds an "Add my past orders" option on the payments page, so customers can claim their earlier guest orders through an emailed link
- Adds Fluent Forms MCP tools to the WordPress Abilities REST API
- Fixes email notifications not being sent for payment forms without a Payment Method field
- Fixes the ff_entry shortcode causing a fatal error on pages that use it
- Fixes entry export including every form field when no fields were selected
- Fixes field labels failing HTML validation because of a redundant aria-label
- Fixes AI Form Builder and MCP tools creating the wrong field type for Dropdown and Simple Text fields
- Restricts ff_entry shortcode values to users who can view entries and to the person who submitted the entry
- Hardens guest order linking so orders are linked to an account only after the buyer confirms their email
- Hardens payment validation against invalid amounts, quantities, and checkbox payment values
- Hardens form permission checks and security for form theme settings in shortcodes and blocks
- Hardens form import so a User Registration feed can't grant a higher role than the importer has

= 6.2.15 (Date: September 30, 2026) =
- Adds a Stripe Payment Element option to the inline Stripe field, with Apple Pay and Google Pay
- Adds an Autocomplete setting on form fields so browsers can fill in details like name, email, and address
- Adds a Duplicate option for integration feeds
- Adds an Export option to the Entries page
- Adds an optional per-form AI Agents (WebMCP) setting that describes your form to AI-powered browsers, turned off by default
- Fixes the fluentform_info shortcode output so it is escaped safely
- Fixes Stripe 3D Secure payments not completing on conversational forms
- Fixes CleanTalk checking the same submission more than once
- Fixes the default report date range missing today's entries on sites ahead of UTC
- Fixes conversational forms that could not be edited after their fields were updated through MCP
- Hardens input sanitization and permission checks across field settings, blocks, and entries

= 6.2.14 (Date: September 15, 2026) =
- Improves Stripe payment confirmation when updates arrive after checkout
- Improves payment retries and checkout confirmation messages
- Improves subscription trial, installment, and custom amount processing
- Improves refund and completed payment consistency
- Refines payment totals for conditional quantities and inventory-controlled items
- Improves notification delivery for valid zero-value orders
- Refines manager search and admin data handling
- Improves form import reliability
- Improves Save & Resume, entry status, and payment receipt handling
- Improves compatibility for advanced Date field configuration

= 6.2.13 (Date: August 22, 2026) =
- Adds minimum and maximum selection limits for checkbox and multi-select fields
- Improves the Other option (checkable inputs) so a preselected value shows its text input on page load
- Improves accessibility of the required Other input with proper validation state
- Fixes the empty Other marker showing in stored entries, email, and PDF output
- Fixes file type validation so extensions are matched case-insensitively on upload and import
- Fixes Global Inventory mappings being lost through Bulk Edit and save
- Fixes target="_blank" being stripped from Confirmation Message links
- Fixes the captcha notice showing when no captcha type is selected
- Fixes geolocation falling back to the next provider when the ipinfo token fails

= 6.2.12 (Date: August 10, 2026) =
- Adds an optional MCP server that lets AI assistants work with your forms, entries, and reports, turned off by default
- Adds a Spam option to the entry status filter on the entries list
- Adds a notice when global captcha auto load is enabled but the keys are missing
- Improves the Steps progress indicator so you can click it to move between steps, like Tabs
- Improves how cookie smartcode values are handled and displayed
- Fixes a fatal error during Stripe checkout when pushing metadata
- Fixes Keyword-Based Restriction not blocking keywords in other alphabets, such as Cyrillic
- Fixes http:// being added to smartcode URLs in the email editor
- Fixes captcha fields not being added back to the form
- Fixes the bulk action bar showing when no entries are selected
- Fixes pagination alignment on the forms, entries, and payments lists
- Hardens output escaping and authorization across entries, reports, integrations, and payments
- Restricts payment bulk actions to the Manage Payments permission and revenue and payment type reports to the View Payments permission
- Restricts Slack integration requests to Slack hosts

### 6.2.3 (Date: May 21, 2026) =
- Adds option group support for Dropdown and Multi-select fields
- Adds pinned column support in the entries table
- Adds new icon presets, SVG icon support, and active/inactive color options for the Ratings field
- Adds search to the form switcher in entries
- Improves keyboard navigation in the entries table
- Improves accessibility for fixed columns and action buttons in entries
- Updates DOMPurify, PostCSS, and the Babel transform helper to address security vulnerabilities (CVE-2026-44728)
- Fixes conditional logic settings not showing for custom fields in the editor
- Fixes conditional logic not-equal check when the target field has no value
- Fixes Name field layout when a sub-field has no label
- Fixes text and list formatting differences between the editor and preview
- Fixes AI form builder losing field hints for non-English prompts
- Fixes missing submission date in Excel exports
- Fixes garbled export filenames for forms with non-Latin titles
- Fixes form import breaking confirmation and notification settings
- Fixes the Find feature missing forms inside page builder popups
- Fixes entries not sorting by actual submission date
- Fixes form import corrupting custom CSS and JavaScript code
- Fixes visual artifacts in the collapsed form settings sidebar
- Fixes Global Settings sidebar collapse toggle not working on desktop
- Fixes the Excel export option incorrectly labeled as xlsv
- Fixes entry Next and Previous navigation breaking on sites that use a custom database table prefix
- Fixes fatal error when a Textarea field receives an array value during submission processing
- Fixes multi-word Google Fonts not loading in conversational forms
- Fixes textdomain_just_in_time notice on WordPress 6.7 and later, including WP Staging staging environments
- Fixes several strings that could not be translated on non-English admin sites
- Fixes the Entries page label showing garbled text on German-language sites
- Fixes confirmation redirect URL losing query-string values with encoded characters

### 6.2.2 (Date: April 23, 2026) =
- Hardens email attachment path resolution to keep notification attachments inside allowed paths
- Hardens predefined form payload handling and confirmation validation
- Improves compatibility for legacy predefined field option validation
- Enforces form-scoped access for submission collection and print endpoints
- Tightens allowed-forms scope handling for form managers
- Ensures form settings are normalized before use
- Preserves integration default field mappings
- Preserves post feed draft values on resume
- Respects user locale in the form editor
- Restores raw cookie values for smartcodes
- Updates `picomatch` from 2.3.1 to 2.3.2
- Improves ACL permission checks and helper coverage for delegated and full-access flows
- Hardens form HTML sanitization by blocking event handlers and escaping permission message shortcode output
- Restricts global integration settings access and protects payment filters AJAX metadata endpoint
- Sanitizes form step settings while preserving safe HTML in step button text
- Adds subscription field support in payment calculations
- Improves entry export to honor submission info selection
- Defers multisite site setup until initialization
- Stabilizes long entry content previews

### 6.2.1 (Date: April 15, 2026) =
- Hardens form-scoped permissions across legacy AJAX and REST actions for settings, entries, reports, logs, exports, and payment routes
- Restores all-forms reporting while limiting aggregate analytics to authorized forms for scoped managers
- Adds opt-in legacy HMAC fallback for pre-6.2.0 encrypted tokens to ease upgrade compatibility
- Adds filter hooks for honeypot, Akismet, and CAPTCHA spam/failed messages
- Adds database indexes to the `form_analytics` table for faster reporting queries
- Adds a framework mbstring fallback for hosts without the extension
- Improves frontend submission reliability by falling back to the form instance AJAX URL when global vars are missing
- Fixes public PDF download support for legacy links
- Fixes draft submissions table support in entry export
- Fixes entries search ACL leakage caused by top-level `orWhereHas`
- Fixes All Entries page localStorage persistence
- Fixes character-limit validation showing the configured message instead of a raw field name
- Fixes numeric validation so numeric-looking text is no longer treated as a number
- Fixes WPML addon activation failing with an `Invalid plugin` error

### 6.2.0 (Date: April 01, 2026) =
- Upgrades internal framework for better performance and PHP 8.4 support
- Improves Stripe payment confirmation security
- Improves data export security
- Improves database query performance for reports
- Adds filter hook for conversational form extra inputs
- Fixes textarea line breaks not displaying correctly in entries
- Improves overall plugin security and stability
- Dev: [Upgrade Guide for developers](https://developers.fluentforms.com/upgrade-guide/6.2.0/)

### 6.1.15 (Date: January 30, 2026) =
- Adds prefix and suffix support for textarea, url and password input
- Adds suggested plugin page to show verified plugins
- Adds mobile keyboard type options for number and mask input
- Adds default form style share and apply to newly created forms
- Improves AI form builder security
- Improves multiselect accessibility
- Improves form title generation in form history
- Improves form saving UX
- Fixes serial number concurrency in submission using hook

### 6.1.13 (Date: January 14, 2026) =
- Adds mobile keyboard type option for numeric and Mask Input fields
- Adds 'Inherit Theme' option for Form Style Template in Elementor widget
- Adds more string translation support for WPML
- Improves country names according to the latest ISO 3166-1 alpha-2 list
- Fixes Business Logo upload issue in payment settings
- Fixes Dynamic SmartCode not working for conversational forms

### 6.1.12 (Date: December 26, 2025) =
- Fixes delay with condition and range slider field
- Fixes top performing form report count
- Fixes Button Style “Other Option” input issue with images
- Improves security and sanitization for confirmation messages

### 6.1.11 (Date: December 4, 2025) =
- Fixes issue with saving showing invalid json
- Fixes default behavior of regex in advanced validation

### 6.1.10 (Date: December 2, 2025) =
- Fix global settings save issue
- Support other option in Conversational Form
- Fix form submission delay issue for a large condition set


### 6.1.5 (Date: October 28, 2025) =
- Adds Gutenberg Block Form Style Customization
- Adds AI Custom CSS support for form creation
- Adds Conversational Form Editor shortcode support ({get.text}, {ip}, etc.)
- Adds warning message for Name Attribute changes to prevent entry data loss
- Adds Dynamic field greyed-out (Pro Feature) visibility
- Improves many untranslatable strings throughout the plugin. eg: ("for each month", "Signup Fee for", etc.)
- Improves Design Preview color handling with block themes
- Fixes Payment Form submission failures inside Elementor popups
- Fixes Custom style CSS backtick insertion issue
- Fixes country name from "Turkey" to "Türkiye" across all references
- Fixes {user.meta.meta_key} shortcode for non-English languages
- Fixes Advanced Filter UX issue with persistent dialog box
- Fixes textarea line break in entry import/export
- Fixes Entries table showing option values instead of labels for radio/select fields
- Fixes Quantity field default value not working with conditional logic

### 6.1.4 (Date: September 23, 2025) =
- Fixes Elementor backend editor not working when Fluent Forms was added
- Fixes the multiple choice field not working in Elementor popup
- Fixes Report Page UI not properly showing in RTL
- Fixes Stripe payment error when global auto-load CAPTCHA is enabled in conversational forms
- Fixes the Conversational Form Phone Field to return numbers in the full International format
- Fixes Custom User Meta Fields not populating
- Fixes the phone field search input style height
- Fixes email notification triggering for empty payment method form
- Fixes the PDF Download link in confirmation message
- Fixes PHP 8 compatibility issues with Excel exports
- Fixes the range slider in conversational forms causing incorrect progress percentage



[View complete changelog history](https://fluentforms.com/docs/changelog/)

## Support and Documentation

For additional information and support:

- [Demo](https://fluentforms.com/forms/)
- [User Guide](https://wpmanageninja.com/docs/fluent-form/)
- [Youtube Video Tutorials](https://www.youtube.com/playlist?list=PLXpD0vT4thWEY6CbwMISKDiXOd5KPC6wo)
- [Get Support](https://wpmanageninja.com/support-tickets/)
- [Official Facebook Community](https://www.facebook.com/groups/fluentforms/)
