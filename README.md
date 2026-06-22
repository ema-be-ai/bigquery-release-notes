# BigQuery Pulse — Release Notes Dashboard & X Share

BigQuery Pulse is a responsive single-page web dashboard designed to track, aggregate, and share Google BigQuery release notes. It fetches official release feeds, groups updates dynamically by category (e.g., Features, Announcements, Issues, Breaking Changes), and includes a Twitter/X sharing panel with live drafting, character validation, templates, and mockup previews.

---

## 🚀 Key Features

*   **RSS Atom Feed Integration**: Fetches release notes in real-time from the official Google Cloud BigQuery RSS feed.
*   **Segmented BeautifulSoup Parsing**: Automatically groups feed items based on `<h3>` tags to accurately isolate Features, Announcements, Issues, Changes, and Breaking Changes.
*   **In-Memory caching**: Local caching mechanism of 10 minutes to minimize feed requests and accelerate load times.
*   **Robust Network Fallbacks**: Automatically falls back to using cached release details if the network request fails, avoiding application downtime.
*   **Dynamic Filtering**: Instant keyword searches and category filters on the client-side.
*   **X (Twitter) Draft Composer**:
    *   **Preconfigured Templates**: Generate short, standard, or detailed templates.
    *   **Live Preview Mockup**: Visualizes formatting, links, and hashtags exactly as they would appear on Twitter.
    *   **Character Limits**: Real-time counter protecting the 280-character limit.
    *   **Intent integration**: Easily opens the native X share composer pre-filled with the drafted post.

---

## 🛠️ Technology Stack

*   **Backend**: Python, Flask, BeautifulSoup4, Requests
*   **Frontend**: HTML5, Vanilla JavaScript, CSS3
*   **Icons & Fonts**: FontAwesome v6, Google Fonts (Outfit & Plus Jakarta Sans)

---

## 📂 Directory Structure

```text
├── app.py              # Flask server backend, XML parsing & cache logic
├── news.txt            # Local reference document
├── summary.txt         # Local reference document summary
├── README.md           # Project documentation (this file)
├── templates/
│   └── index.html      # Frontend HTML page template
└── static/
    ├── css/
    │   └── style.css   # Dynamic stylesheet for dark mode & animations
    └── js/
        └── app.js      # Client state management, filters, and composer
```

---

## 🏃 Run the Application Locally

### 1. Prerequisites
Make sure you have Python 3.8+ installed on your system.

### 2. Install Dependencies
Install the required packages using pip:
```bash
pip install flask requests beautifulsoup4
```

### 3. Start the Server
Run the Flask server:
```bash
python app.py
```
By default, the server will start in debug mode on **`http://127.0.0.1:5000`**. Open this address in your browser to view the application.

---

## 🔄 Sample Request/Response Flow
1.  **Request**: The browser calls the backend endpoint `/api/release-notes`.
2.  **Lookup**: The server checks if cached data is under 10 minutes old.
3.  **Fetch & Parse**: If expired, the server requests the Atom XML feed from Google, uses Python's `xml.etree.ElementTree` to parse entries, segments the blocks by headers with `BeautifulSoup`, caches the list, and serves a JSON payload back to the browser.
4.  **UI Render**: JavaScript filters notes by active sidebar parameters, then injects release cards into the browser DOM dynamically.
