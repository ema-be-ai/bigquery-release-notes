document.addEventListener('DOMContentLoaded', () => {
    // State Variables
    let allReleaseNotes = [];
    let activeCategory = 'all';
    let searchQuery = '';
    let selectedNote = null;

    // DOM Elements
    const feedContainer = document.getElementById('feedContainer');
    const skeletonContainer = document.getElementById('skeletonContainer');
    const errorContainer = document.getElementById('errorContainer');
    const errorMessageText = document.getElementById('errorMessageText');
    const emptyState = document.getElementById('emptyState');
    
    const refreshBtn = document.getElementById('refreshBtn');
    const refreshIcon = document.getElementById('refreshIcon');
    const retryBtn = document.getElementById('retryBtn');
    
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const categoryPills = document.querySelectorAll('.category-pill');
    const cacheStatus = document.getElementById('cacheStatus');
    
    // Composer Elements
    const composerPanel = document.getElementById('composerPanel');
    const composerOverlay = document.getElementById('composerOverlay');
    const closeComposerBtn = document.getElementById('closeComposerBtn');
    const cancelTweetBtn = document.getElementById('cancelTweetBtn');
    const postTweetBtn = document.getElementById('postTweetBtn');
    const tweetTextarea = document.getElementById('tweetTextarea');
    const charCounter = document.getElementById('charCounter');
    
    const composerBadge = document.getElementById('composerBadge');
    const composerDate = document.getElementById('composerDate');
    const composerNoteText = document.getElementById('composerNoteText');
    
    const btnTemplateShort = document.getElementById('btnTemplateShort');
    const btnTemplateMedium = document.getElementById('btnTemplateMedium');
    const btnTemplateDetailed = document.getElementById('btnTemplateDetailed');
    
    const mockupTweetText = document.getElementById('mockupTweetText');
    const mockupLinkCard = document.getElementById('mockupLinkCard');

    // -------------------------------------------------------------
    // 1. Fetch Data Functions
    // -------------------------------------------------------------
    async function loadReleaseNotes(bypassCache = false) {
        setLoadingState(true);
        try {
            const url = `/api/release-notes${bypassCache ? '?refresh=true' : ''}`;
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.status === 'success' || data.status === 'warning') {
                allReleaseNotes = data.notes;
                
                // Update Cache Status badge text
                updateCacheBadge(data.source, data.status);
                
                // Render view
                renderFeed();
            } else {
                throw new Error(data.error || 'Failed to fetch release notes');
            }
        } catch (error) {
            console.error('Error fetching release notes:', error);
            showError(error.message);
        } finally {
            setLoadingState(false);
        }
    }

    function setLoadingState(isLoading) {
        if (isLoading) {
            skeletonContainer.style.display = 'flex';
            feedContainer.style.display = 'none';
            errorContainer.style.display = 'none';
            emptyState.style.display = 'none';
            
            refreshIcon.classList.add('spinning');
            refreshBtn.disabled = true;
        } else {
            skeletonContainer.style.display = 'none';
            refreshIcon.classList.remove('spinning');
            refreshBtn.disabled = false;
        }
    }

    function showError(message) {
        skeletonContainer.style.display = 'none';
        feedContainer.style.display = 'none';
        emptyState.style.display = 'none';
        
        errorMessageText.textContent = message;
        errorContainer.style.display = 'flex';
        
        cacheStatus.textContent = 'Disconnected';
        cacheStatus.previousElementSibling.className = 'status-dot';
    }

    function updateCacheBadge(source, status) {
        let text = 'Live Feed';
        let dotClass = 'status-dot online';
        
        if (source === 'cache') {
            text = 'Cached Details';
        } else if (source === 'cache_fallback') {
            text = 'Cache Fallback (Offline)';
            dotClass = 'status-dot syncing';
        }
        
        cacheStatus.textContent = text;
        cacheStatus.previousElementSibling.className = dotClass;
    }

    // -------------------------------------------------------------
    // 2. Render & Filtering Functions
    // -------------------------------------------------------------
    function renderFeed() {
        // Clear container
        feedContainer.innerHTML = '';
        
        // Filter Notes
        const filteredNotes = allReleaseNotes.filter(note => {
            const matchesCategory = activeCategory === 'all' || note.category.toLowerCase() === activeCategory.toLowerCase();
            
            const normalizedText = (note.text + ' ' + note.category + ' ' + note.date).toLowerCase();
            const matchesSearch = normalizedText.includes(searchQuery.toLowerCase());
            
            return matchesCategory && matchesSearch;
        });

        // Toggle Empty state vs Feed Container
        if (filteredNotes.length === 0) {
            feedContainer.style.display = 'none';
            emptyState.style.display = 'flex';
            return;
        }

        emptyState.style.display = 'none';
        feedContainer.style.display = 'flex';

        // Render each card
        filteredNotes.forEach(note => {
            const card = document.createElement('div');
            card.className = 'note-card';
            
            // Set accent border color css variable dynamically
            let badgeColor = '#64748b'; // default general
            if (note.category === 'Feature') badgeColor = '#10b981';
            else if (note.category === 'Announcement') badgeColor = '#3b82f6';
            else if (note.category === 'Issue') badgeColor = '#ef4444';
            else if (note.category === 'Breaking') badgeColor = '#ec4899';
            else if (note.category === 'Change') badgeColor = '#f59e0b';
            
            card.style.setProperty('--badge-color', badgeColor);

            const badgeClass = `badge-${note.category.toLowerCase()}`;
            
            card.innerHTML = `
                <div class="note-header">
                    <div class="badge-and-date">
                        <span class="category-badge ${badgeClass}">${escapeHtml(note.category)}</span>
                        <span class="note-date">${escapeHtml(note.date)}</span>
                    </div>
                    <div class="note-actions">
                        <button class="action-icon-btn copy-btn" title="Copy text content" data-id="${note.id}">
                            <i class="fa-regular fa-copy"></i>
                        </button>
                        <button class="action-icon-btn tweet-this-btn" title="Tweet this update" data-id="${note.id}">
                            <i class="fa-brands fa-x-twitter"></i>
                        </button>
                    </div>
                </div>
                <div class="note-description">
                    ${note.html}
                </div>
                <div class="note-footer">
                    <a href="${escapeHtml(note.link)}" target="_blank" rel="noopener noreferrer" class="source-link">
                        <span>Official Release Docs</span>
                        <i class="fa-solid fa-up-right-from-square"></i>
                    </a>
                </div>
            `;
            
            feedContainer.appendChild(card);
        });

        // Add event listeners on elements
        addCardEventHandlers();
    }

    function addCardEventHandlers() {
        // Copy to clipboard buttons
        document.querySelectorAll('.copy-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const noteId = btn.getAttribute('data-id');
                const note = allReleaseNotes.find(n => n.id === noteId);
                if (note) {
                    navigator.clipboard.writeText(note.text).then(() => {
                        // Change icon to checkmark momentarily
                        const icon = btn.querySelector('i');
                        icon.className = 'fa-solid fa-check';
                        icon.style.color = '#10b981';
                        setTimeout(() => {
                            icon.className = 'fa-regular fa-copy';
                            icon.style.color = '';
                        }, 2000);
                    });
                }
            });
        });

        // Tweet share buttons
        document.querySelectorAll('.tweet-this-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const noteId = btn.getAttribute('data-id');
                const note = allReleaseNotes.find(n => n.id === noteId);
                if (note) {
                    openComposer(note);
                }
            });
        });
    }

    // Helper to escape HTML tags in attributes
    function escapeHtml(unsafe) {
        return unsafe
             .replace(/&/g, "&amp;")
             .replace(/</g, "&lt;")
             .replace(/>/g, "&gt;")
             .replace(/"/g, "&quot;")
             .replace(/'/g, "&#039;");
    }

    // -------------------------------------------------------------
    // 3. Tweet Composer Logic
    // -------------------------------------------------------------
    function openComposer(note) {
        selectedNote = note;
        
        // Update Side drawer metadata
        composerBadge.textContent = note.category;
        composerBadge.className = `preview-badge badge-${note.category.toLowerCase()}`;
        composerDate.textContent = note.date;
        composerNoteText.textContent = note.text;
        
        // Setup base styles for mockup X link card
        const cardDomain = mockupLinkCard.querySelector('.mockup-card-domain');
        const cardTitle = mockupLinkCard.querySelector('.mockup-card-title');
        
        try {
            const urlObj = new URL(note.link);
            cardDomain.textContent = urlObj.hostname;
        } catch(e) {
            cardDomain.textContent = 'cloud.google.com';
        }
        cardTitle.textContent = `BigQuery Release Notes - ${note.date}`;

        // Set default template: Standard
        applyTemplate('medium');

        // Open composer panel
        composerPanel.classList.add('open');
        composerOverlay.classList.add('open');
        
        // Auto focus and select textarea
        setTimeout(() => {
            tweetTextarea.focus();
        }, 150);
    }

    function closeComposer() {
        composerPanel.classList.remove('open');
        composerOverlay.classList.remove('open');
        selectedNote = null;
    }

    function getTruncatedText(text, limit = 120) {
        if (text.length <= limit) return text;
        return text.substring(0, limit) + '...';
    }

    function applyTemplate(type) {
        if (!selectedNote) return;

        const date = selectedNote.date;
        const category = selectedNote.category;
        const noteText = selectedNote.text;
        const link = selectedNote.link;

        let tweetText = '';

        if (type === 'short') {
            // Short snippet
            const snippet = getTruncatedText(noteText, 140);
            tweetText = `BigQuery update (${category}): ${snippet} ${link}`;
        } else if (type === 'medium') {
            // Standard Cloud Update template
            const snippet = getTruncatedText(noteText, 140);
            tweetText = `🚀 BigQuery Release Update\n\n📅 ${date}\n📌 Category: #${category}\n\n${snippet}\n\nRead more:\n${link}`;
        } else if (type === 'detailed') {
            // More details
            const snippet = getTruncatedText(noteText, 160);
            tweetText = `📢 Google BigQuery Release notes | ${date}\n\n🔥 ${category} Update:\n${snippet}\n\nLearn more here:\n${link}`;
        }

        tweetTextarea.value = tweetText;
        updateTweetLength();
    }

    function updateTweetLength() {
        const text = tweetTextarea.value;
        const remaining = 280 - text.length;
        
        charCounter.textContent = remaining;
        
        // Style counter based on characters left
        if (remaining < 0) {
            charCounter.className = 'char-counter danger';
            postTweetBtn.disabled = true;
        } else if (remaining < 40) {
            charCounter.className = 'char-counter warning';
            postTweetBtn.disabled = false;
        } else {
            charCounter.className = 'char-counter';
            postTweetBtn.disabled = false;
        }

        if (text.trim() === '') {
            postTweetBtn.disabled = true;
        }

        // Update Live Mockup Box
        updateLiveMockup(text);
    }

    function updateLiveMockup(text) {
        // Highlight links and hashtags in the mockup to make it look hyper-realistic!
        let formatted = escapeHtml(text);
        
        // Simple regex highlighting for demo purposes
        // Highlight URL links
        formatted = formatted.replace(/(https?:\/\/[^\s]+)/g, '<span style="color: #1d9bf0;">$1</span>');
        // Highlight Hashtags
        formatted = formatted.replace(/(#[a-zA-Z0-9_]+)/g, '<span style="color: #1d9bf0;">$1</span>');
        
        mockupTweetText.innerHTML = formatted || '<span style="color: #71767b;">Draft content goes here...</span>';
    }

    // -------------------------------------------------------------
    // 4. Bind Event Listeners
    // -------------------------------------------------------------
    
    // Refresh Button Click
    refreshBtn.addEventListener('click', () => {
        loadReleaseNotes(true);
    });

    // Retry Button click on error container
    retryBtn.addEventListener('click', () => {
        loadReleaseNotes(true);
    });

    // Search input typing
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        
        if (searchQuery.trim() !== '') {
            clearSearchBtn.style.display = 'block';
        } else {
            clearSearchBtn.style.display = 'none';
        }
        
        renderFeed();
    });

    // Clear Search button click
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        searchInput.focus();
        renderFeed();
    });

    // Category pill filtering
    categoryPills.forEach(pill => {
        pill.addEventListener('click', () => {
            // Remove active classes
            categoryPills.forEach(p => p.classList.remove('active'));
            // Set current active
            pill.classList.add('active');
            activeCategory = pill.getAttribute('data-category');
            renderFeed();
        });
    });

    // Composer close triggers
    closeComposerBtn.addEventListener('click', closeComposer);
    cancelTweetBtn.addEventListener('click', closeComposer);
    composerOverlay.addEventListener('click', closeComposer);

    // Textarea editing
    tweetTextarea.addEventListener('input', updateTweetLength);

    // Template Button clicks
    btnTemplateShort.addEventListener('click', () => applyTemplate('short'));
    btnTemplateMedium.addEventListener('click', () => applyTemplate('medium'));
    btnTemplateDetailed.addEventListener('click', () => applyTemplate('detailed'));

    // Post Tweet button trigger
    postTweetBtn.addEventListener('click', () => {
        if (!selectedNote) return;
        const text = tweetTextarea.value;
        
        // Open the native Twitter/X Web intent composer
        const encodedText = encodeURIComponent(text);
        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodedText}`;
        window.open(twitterUrl, '_blank', 'noopener,noreferrer');
        
        // Close composer
        closeComposer();
    });

    // -------------------------------------------------------------
    // 5. Initial App Load
    // -------------------------------------------------------------
    loadReleaseNotes(false);
});
