import time
from flask import Flask, jsonify, render_template
import requests
from bs4 import BeautifulSoup
import os
import xml.etree.ElementTree as ET

app = Flask(__name__)

# Cache for release notes
# Structure: { "data": [...], "timestamp": float }
_cache = {
    "data": None,
    "timestamp": 0
}
CACHE_DURATION_SEC = 600  # 10 minutes

def fetch_and_parse_release_notes():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
    }
    response = requests.get(url, headers=headers, timeout=15)
    if response.status_code != 200:
        raise Exception(f"Failed to fetch release notes: HTTP {response.status_code}")
        
    root = ET.fromstring(response.content)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    entries = root.findall('atom:entry', ns)
    
    parsed_items = []
    
    for idx, entry in enumerate(entries):
        title_el = entry.find('atom:title', ns)
        date_str = title_el.text if title_el is not None else ""
        
        link_el = entry.find('atom:link', ns)
        base_link = "https://cloud.google.com/bigquery/docs/release-notes"
        if link_el is not None:
            base_link = link_el.attrib.get('href', base_link)
            
        updated_el = entry.find('atom:updated', ns)
        updated_str = updated_el.text if updated_el is not None else ""
        
        content_el = entry.find('atom:content', ns)
        if content_el is None:
            continue
            
        html_content = content_el.text if content_el.text else ""
        content_soup = BeautifulSoup(html_content, "html.parser")
        
        # Find all h3 tags and group the content underneath them
        h3s = content_soup.find_all("h3")
        if not h3s:
            # Fallback if no h3 tags present
            text_content = content_soup.get_text().strip()
            anchor = date_str.replace(" ", "_")
            parsed_items.append({
                "id": f"note-{idx}-0",
                "date": date_str,
                "updated": updated_str,
                "category": "General",
                "html": str(content_soup),
                "text": text_content,
                "link": f"{base_link}#{anchor}"
            })
            continue
            
        current_category = "General"
        current_elements = []
        sub_idx = 0
        
        # Iterate over elements to segment content
        for child in content_soup.children:
            if child.name == 'h3':
                if current_elements:
                    # Save the accumulated block
                    group_soup = BeautifulSoup("", "html.parser")
                    for el in current_elements:
                        group_soup.append(el)
                    text_content = group_soup.get_text().strip()
                    anchor = f"{date_str.replace(' ', '_')}"
                    parsed_items.append({
                        "id": f"note-{idx}-{sub_idx}",
                        "date": date_str,
                        "updated": updated_str,
                        "category": current_category,
                        "html": "".join(str(el) for el in current_elements),
                        "text": text_content,
                        "link": f"{base_link}#{anchor}"
                    })
                    sub_idx += 1
                current_category = child.text.strip()
                current_elements = []
            elif child.name is not None or (isinstance(child, str) and child.strip()):
                current_elements.append(child)
                
        # Append the last remaining block
        if current_elements:
            group_soup = BeautifulSoup("", "html.parser")
            for el in current_elements:
                group_soup.append(el)
            text_content = group_soup.get_text().strip()
            anchor = f"{date_str.replace(' ', '_')}"
            parsed_items.append({
                "id": f"note-{idx}-{sub_idx}",
                "date": date_str,
                "updated": updated_str,
                "category": current_category,
                "html": "".join(str(el) for el in current_elements),
                "text": text_content,
                "link": f"{base_link}#{anchor}"
            })
            
    return parsed_items


@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    force_refresh = requests.status_codes # Wait, we can get query param
    from flask import request
    bypass_cache = request.args.get('refresh', 'false').lower() == 'true'
    
    current_time = time.time()
    
    if bypass_cache or _cache["data"] is None or (current_time - _cache["timestamp"] > CACHE_DURATION_SEC):
        try:
            notes = fetch_and_parse_release_notes()
            _cache["data"] = notes
            _cache["timestamp"] = current_time
            return jsonify({
                "status": "success",
                "source": "network",
                "notes": notes
            })
        except Exception as e:
            # If fetch fails but we have cached data, return the cache with a warning
            if _cache["data"] is not None:
                return jsonify({
                    "status": "warning",
                    "source": "cache_fallback",
                    "error": str(e),
                    "notes": _cache["data"]
                })
            return jsonify({
                "status": "error",
                "error": str(e)
            }), 500
    else:
        return jsonify({
            "status": "success",
            "source": "cache",
            "notes": _cache["data"]
        })

if __name__ == '__main__':
    # Make sure static and template folders exist
    os.makedirs('templates', exist_ok=True)
    os.makedirs('static/css', exist_ok=True)
    os.makedirs('static/js', exist_ok=True)
    app.run(debug=True, port=5000)
