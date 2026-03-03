// ===== YouTube Best Videos Finder — Main Application =====

// ===== STATE =====
const state = {
  apiKey: localStorage.getItem('yt_scout_api_key') || '',
  allVideos: [],
  filteredVideos: [],
  sortField: 'likeRatio',
  sortAsc: false,
  viewMode: 'cards', // 'cards' or 'table'
};

// ===== DOM REFS =====
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const els = {
  apiKeyModal: $('#api-key-modal'),
  apiKeyInput: $('#api-key-input'),
  saveApiKeyBtn: $('#save-api-key-btn'),
  changeApiKeyBtn: $('#change-api-key-btn'),

  searchForm: $('#search-form'),
  searchInput: $('#search-input'),
  searchBtn: $('#search-btn'),
  btnText: $('.btn-text'),
  btnLoader: $('.btn-loader'),
  regionSelect: $('#region-select'),
  daysSelect: $('#days-select'),
  maxResultsSelect: $('#max-results-select'),

  filtersSection: $('#filters-section'),
  filtersBody: $('#filters-body'),
  toggleFiltersBtn: $('#toggle-filters-btn'),
  exportCsvBtn: $('#export-csv-btn'),

  minViewsSlider: $('#min-views-slider'),
  minViewsValue: $('#min-views-value'),
  minLikeRatioSlider: $('#min-like-ratio-slider'),
  minLikeRatioValue: $('#min-like-ratio-value'),
  minCommentRatioSlider: $('#min-comment-ratio-slider'),
  minCommentRatioValue: $('#min-comment-ratio-value'),
  excludeKeywords: $('#exclude-keywords'),
  englishOnly: $('#english-only'),

  statsBar: $('#stats-bar'),
  statTotal: $('#stat-total'),
  statFiltered: $('#stat-filtered'),
  statAvgLikeRatio: $('#stat-avg-like-ratio'),
  statAvgCommentRatio: $('#stat-avg-comment-ratio'),

  resultsSection: $('#results-section'),
  resultsTitle: $('#results-title'),
  resultsCards: $('#results-cards'),
  resultsTableWrapper: $('#results-table-wrapper'),
  resultsTableBody: $('#results-table-body'),
  noResults: $('#no-results'),

  viewCardsBtn: $('#view-cards-btn'),
  viewTableBtn: $('#view-table-btn'),

  loadingSection: $('#loading-section'),
  loadingText: $('#loading-text'),
  loadingProgressBar: $('#loading-progress-bar'),

  suggestionsSection: $('#suggestions-section'),
  suggestionsChips: $('#suggestions-chips'),

  hero: $('#hero'),
};

// ===== INIT =====
function init() {
  if (!state.apiKey) {
    showApiKeyModal();
  }

  // Event listeners
  els.saveApiKeyBtn.addEventListener('click', saveApiKey);
  els.apiKeyInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveApiKey();
  });
  els.changeApiKeyBtn.addEventListener('click', showApiKeyModal);
  els.searchForm.addEventListener('submit', handleSearch);

  // Filters
  els.minViewsSlider.addEventListener('input', () => {
    els.minViewsValue.textContent = formatNumber(+els.minViewsSlider.value);
    applyFilters();
  });
  els.minLikeRatioSlider.addEventListener('input', () => {
    els.minLikeRatioValue.textContent = (+els.minLikeRatioSlider.value).toFixed(1) + '%';
    applyFilters();
  });
  els.minCommentRatioSlider.addEventListener('input', () => {
    els.minCommentRatioValue.textContent = (+els.minCommentRatioSlider.value).toFixed(1) + '%';
    applyFilters();
  });
  els.excludeKeywords.addEventListener('input', debounce(applyFilters, 400));
  els.englishOnly.addEventListener('change', applyFilters);

  // Toggle filters
  els.toggleFiltersBtn.addEventListener('click', () => {
    const isHidden = els.filtersBody.classList.toggle('hidden');
    els.toggleFiltersBtn.textContent = isHidden ? 'Hiện bộ lọc' : 'Ẩn bộ lọc';
  });

  // Export
  els.exportCsvBtn.addEventListener('click', exportToCSV);

  // View toggle
  els.viewCardsBtn.addEventListener('click', () => switchView('cards'));
  els.viewTableBtn.addEventListener('click', () => switchView('table'));

  // Sort buttons
  $$('.sort-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const field = btn.dataset.sort;
      if (state.sortField === field) {
        state.sortAsc = !state.sortAsc;
      } else {
        state.sortField = field;
        state.sortAsc = false;
      }
      $$('.sort-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      btn.textContent = btn.textContent.replace(/ [↑↓]$/, '') + (state.sortAsc ? ' ↑' : ' ↓');
      applyFilters();
    });
  });
}

// ===== API KEY =====
function showApiKeyModal() {
  els.apiKeyModal.classList.remove('hidden');
  els.apiKeyInput.value = state.apiKey;
  setTimeout(() => els.apiKeyInput.focus(), 100);
}

function saveApiKey() {
  const key = els.apiKeyInput.value.trim();
  if (!key) {
    els.apiKeyInput.style.borderColor = 'var(--red)';
    return;
  }
  state.apiKey = key;
  localStorage.setItem('yt_scout_api_key', key);
  els.apiKeyModal.classList.add('hidden');
}

// ===== YOUTUBE API =====
async function searchYouTube(query, regionCode, publishedAfter, maxResults) {
  const results = [];
  let nextPageToken = '';
  let fetched = 0;

  while (fetched < maxResults) {
    const perPage = Math.min(50, maxResults - fetched);
    const params = new URLSearchParams({
      part: 'snippet',
      q: query,
      type: 'video',
      maxResults: perPage,
      order: 'relevance',
      publishedAfter: publishedAfter,
      safeSearch: 'moderate',
      key: state.apiKey,
    });
    if (regionCode) params.set('regionCode', regionCode);
    if (nextPageToken) params.set('pageToken', nextPageToken);

    const resp = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`);
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err?.error?.message || `YouTube API error: ${resp.status}`);
    }
    const data = await resp.json();

    for (const item of data.items || []) {
      results.push({
        videoId: item.id.videoId,
        title: item.snippet.title,
        channelTitle: item.snippet.channelTitle,
        channelId: item.snippet.channelId,
        publishedAt: item.snippet.publishedAt,
        thumbnail: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url,
      });
    }

    fetched += data.items?.length || 0;
    nextPageToken = data.nextPageToken || '';
    if (!nextPageToken) break;
  }

  return results;
}

async function fetchVideoStats(videoIds) {
  const stats = {};
  // Batch in groups of 50
  for (let i = 0; i < videoIds.length; i += 50) {
    const batch = videoIds.slice(i, i + 50);
    const params = new URLSearchParams({
      part: 'statistics,contentDetails',
      id: batch.join(','),
      key: state.apiKey,
    });

    const resp = await fetch(`https://www.googleapis.com/youtube/v3/videos?${params}`);
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err?.error?.message || `Stats API error: ${resp.status}`);
    }
    const data = await resp.json();

    for (const item of data.items || []) {
      stats[item.id] = {
        views: parseInt(item.statistics.viewCount || '0', 10),
        likes: parseInt(item.statistics.likeCount || '0', 10),
        comments: parseInt(item.statistics.commentCount || '0', 10),
        duration: item.contentDetails?.duration || '',
      };
    }
  }
  return stats;
}

// ===== CORE LOGIC =====
function calculateRatios(videos) {
  return videos.map((v) => {
    const views = v.views || 0;
    const likeRatio = views > 0 ? (v.likes / views) * 100 : 0;
    const commentRatio = views > 0 ? (v.comments / views) * 100 : 0;
    return { ...v, likeRatio, commentRatio };
  });
}

function isLikelyEnglish(text) {
  // Simple heuristic: check if >80% of chars are basic Latin, digits, or common punctuation
  const latinChars = text.replace(/[\s\d\W]/g, '');
  if (latinChars.length === 0) return true;
  const ascii = latinChars.replace(/[^\x20-\x7E]/g, '');
  return ascii.length / latinChars.length > 0.7;
}

function removeDuplicates(videos) {
  const seen = new Set();
  return videos.filter((v) => {
    if (seen.has(v.videoId)) return false;
    seen.add(v.videoId);
    return true;
  });
}

function applyFilters() {
  const minViews = +els.minViewsSlider.value;
  const minLikeRatio = +els.minLikeRatioSlider.value;
  const minCommentRatio = +els.minCommentRatioSlider.value;
  const englishOnly = els.englishOnly.checked;
  const excludeRaw = els.excludeKeywords.value.trim();
  const excludeWords = excludeRaw
    ? excludeRaw.split(',').map((w) => w.trim().toLowerCase()).filter(Boolean)
    : [];

  let filtered = state.allVideos.filter((v) => {
    if (v.views < minViews) return false;
    if (v.likeRatio < minLikeRatio) return false;
    if (v.commentRatio < minCommentRatio) return false;
    if (englishOnly && !isLikelyEnglish(v.title)) return false;
    if (excludeWords.length > 0) {
      const titleLower = v.title.toLowerCase();
      if (excludeWords.some((w) => titleLower.includes(w))) return false;
    }
    return true;
  });

  // Sort
  filtered.sort((a, b) => {
    let valA, valB;
    switch (state.sortField) {
      case 'likeRatio': valA = a.likeRatio; valB = b.likeRatio; break;
      case 'commentRatio': valA = a.commentRatio; valB = b.commentRatio; break;
      case 'views': valA = a.views; valB = b.views; break;
      case 'likes': valA = a.likes; valB = b.likes; break;
      case 'comments': valA = a.comments; valB = b.comments; break;
      case 'date': valA = new Date(a.publishedAt).getTime(); valB = new Date(b.publishedAt).getTime(); break;
      default: valA = a.likeRatio; valB = b.likeRatio;
    }
    return state.sortAsc ? valA - valB : valB - valA;
  });

  state.filteredVideos = filtered;
  updateStats();
  renderResults();
}

// ===== SEARCH HANDLER =====
async function handleSearch(e) {
  e.preventDefault();
  const query = els.searchInput.value.trim();
  if (!query) return;
  if (!state.apiKey) {
    showApiKeyModal();
    return;
  }

  // UI: loading state
  setLoading(true);
  els.searchBtn.disabled = true;

  try {
    const regionCode = els.regionSelect.value;
    const days = parseInt(els.daysSelect.value, 10);
    const maxResults = parseInt(els.maxResultsSelect.value, 10);

    const publishedAfter = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

    // Step 1: Search
    setLoadingProgress(10, 'Đang tìm kiếm YouTube...');
    const searchResults = await searchYouTube(query, regionCode, publishedAfter, maxResults);
    if (searchResults.length === 0) {
      throw new Error('Không tìm thấy video nào. Thử từ khóa hoặc khoảng thời gian khác.');
    }

    // Step 2: Fetch stats
    setLoadingProgress(40, `Đang lấy thống kê cho ${searchResults.length} video...`);
    const videoIds = searchResults.map((v) => v.videoId);
    const statsMap = await fetchVideoStats(videoIds);

    // Step 3: Merge data
    setLoadingProgress(70, 'Đang tính tỷ lệ tương tác...');
    let videos = searchResults.map((v) => ({
      ...v,
      views: statsMap[v.videoId]?.views || 0,
      likes: statsMap[v.videoId]?.likes || 0,
      comments: statsMap[v.videoId]?.comments || 0,
      duration: statsMap[v.videoId]?.duration || '',
      url: `https://www.youtube.com/watch?v=${v.videoId}`,
    }));

    // Step 4: Remove duplicates & calculate ratios
    videos = removeDuplicates(videos);
    videos = calculateRatios(videos);

    setLoadingProgress(90, 'Đang lọc video nổi bật...');
    await sleep(300); // brief pause for UX

    state.allVideos = videos;
    applyFilters();

    // Show results UI
    setLoadingProgress(100, 'Hoàn tất!');
    await sleep(200);

    els.filtersSection.classList.remove('hidden');
    els.statsBar.classList.remove('hidden');
    els.resultsSection.classList.remove('hidden');
    els.resultsTitle.textContent = `Kết quả cho "${query}"`;

    // Generate & show related suggestions
    const suggestions = generateSuggestions(query, videos);
    renderSuggestions(suggestions);

    // Shrink hero for more space
    els.hero.style.paddingTop = '24px';
    els.hero.style.paddingBottom = '16px';

  } catch (err) {
    alert(`Lỗi: ${err.message}`);
    console.error(err);
  } finally {
    setLoading(false);
    els.searchBtn.disabled = false;
  }
}

// ===== RENDERING =====
function renderResults() {
  const videos = state.filteredVideos;

  if (videos.length === 0) {
    els.resultsCards.innerHTML = '';
    els.resultsTableBody.innerHTML = '';
    els.noResults.classList.remove('hidden');
    return;
  }
  els.noResults.classList.add('hidden');

  // Cards
  els.resultsCards.innerHTML = videos
    .map((v, i) => `
      <div class="video-card" style="animation-delay: ${Math.min(i * 0.04, 0.8)}s" onclick="window.open('${v.url}', '_blank')">
        <div class="video-card-thumb">
          <img src="${v.thumbnail}" alt="${escapeHtml(v.title)}" loading="lazy" />
          <div class="video-card-badge">👍 ${v.likeRatio.toFixed(1)}%</div>
        </div>
        <div class="video-card-body">
          <div class="video-card-title">${escapeHtml(v.title)}</div>
          <div class="video-card-channel">${escapeHtml(v.channelTitle)} &bull; ${timeAgo(v.publishedAt)}</div>
          <div class="video-card-stats">
            <div class="video-card-stat">
              <div class="video-card-stat-value">${formatCompact(v.views)}</div>
              <div class="video-card-stat-label">Lượt xem</div>
            </div>
            <div class="video-card-stat">
              <div class="video-card-stat-value">${formatCompact(v.likes)}</div>
              <div class="video-card-stat-label">Lượt thích</div>
            </div>
            <div class="video-card-stat">
              <div class="video-card-stat-value">${formatCompact(v.comments)}</div>
              <div class="video-card-stat-label">Bình luận</div>
            </div>
          </div>
          <div class="video-card-ratios">
            <div class="ratio-badge like">👍 ${v.likeRatio.toFixed(1)}%</div>
            <div class="ratio-badge comment">💬 ${v.commentRatio.toFixed(2)}%</div>
          </div>
        </div>
      </div>
    `)
    .join('');

  // Table
  els.resultsTableBody.innerHTML = videos
    .map((v) => `
      <tr onclick="window.open('${v.url}', '_blank')">
        <td><img class="table-thumb" src="${v.thumbnail}" alt="" loading="lazy" /></td>
        <td><div class="table-title">${escapeHtml(v.title)}</div></td>
        <td>${escapeHtml(v.channelTitle)}</td>
        <td>${formatCompact(v.views)}</td>
        <td>${formatCompact(v.likes)}</td>
        <td>${formatCompact(v.comments)}</td>
        <td><span class="table-ratio ${getRatioClass(v.likeRatio)}">${v.likeRatio.toFixed(1)}%</span></td>
        <td><span class="table-ratio ${getRatioClass(v.commentRatio * 10)}">${v.commentRatio.toFixed(2)}%</span></td>
        <td>${new Date(v.publishedAt).toLocaleDateString()}</td>
      </tr>
    `)
    .join('');
}

function updateStats() {
  const all = state.allVideos;
  const filtered = state.filteredVideos;

  els.statTotal.textContent = formatNumber(all.length);
  els.statFiltered.textContent = formatNumber(filtered.length);

  if (filtered.length > 0) {
    const avgLike = filtered.reduce((s, v) => s + v.likeRatio, 0) / filtered.length;
    const avgComment = filtered.reduce((s, v) => s + v.commentRatio, 0) / filtered.length;
    els.statAvgLikeRatio.textContent = avgLike.toFixed(1) + '%';
    els.statAvgCommentRatio.textContent = avgComment.toFixed(2) + '%';
  } else {
    els.statAvgLikeRatio.textContent = '0%';
    els.statAvgCommentRatio.textContent = '0%';
  }
}

function switchView(mode) {
  state.viewMode = mode;
  if (mode === 'cards') {
    els.resultsCards.classList.remove('hidden');
    els.resultsTableWrapper.classList.add('hidden');
    els.viewCardsBtn.classList.add('active');
    els.viewTableBtn.classList.remove('active');
  } else {
    els.resultsCards.classList.add('hidden');
    els.resultsTableWrapper.classList.remove('hidden');
    els.viewCardsBtn.classList.remove('active');
    els.viewTableBtn.classList.add('active');
  }
}

// ===== LOADING UI =====
function setLoading(on) {
  if (on) {
    els.loadingSection.classList.remove('hidden');
    els.resultsSection.classList.add('hidden');
    els.statsBar.classList.add('hidden');
    els.filtersSection.classList.add('hidden');
    els.suggestionsSection.classList.add('hidden');
    els.btnText.classList.add('hidden');
    els.btnLoader.classList.remove('hidden');
  } else {
    els.loadingSection.classList.add('hidden');
    els.btnText.classList.remove('hidden');
    els.btnLoader.classList.add('hidden');
    els.loadingProgressBar.style.width = '0%';
  }
}

function setLoadingProgress(pct, text) {
  els.loadingProgressBar.style.width = pct + '%';
  if (text) els.loadingText.textContent = text;
}

// ===== SUGGESTIONS =====
const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'is', 'it', 'as',
  'was', 'are', 'be', 'has', 'had', 'have', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'can', 'may',
  'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'we', 'they', 'my', 'your', 'his', 'her', 'its', 'our',
  'their', 'me', 'him', 'us', 'them', 'what', 'which', 'who', 'whom', 'how', 'when', 'where', 'why', 'not', 'no',
  'so', 'if', 'then', 'than', 'too', 'very', 'just', 'about', 'up', 'out', 'all', 'been', 'being', 'into', 'over',
  'after', 'before', 'between', 'under', 'again', 'further', 'here', 'there', 'each', 'some', 'such', 'more',
  'most', 'other', 'any', 'only', 'same', 'new', 'old', 'get', 'got', 'make', 'made', 'like', 'use', 'using',
  'used', 'also', 'one', 'two', 'first', 'video', 'videos', 'best', 'top', 'way', 'ways', 'thing', 'things',
  'really', 'actually', 'much', 'many', 'every', 'full', 'watch', 'watching', 'part', 'episode', 'official',
  '2024', '2025', '2026', '2027', 'vs', 'ft', 'review', 'tutorial', 'explained', 'day', 'days', 'week',
]);

function generateSuggestions(query, videos) {
  const queryWords = query.toLowerCase().split(/\s+/).filter(Boolean);
  const phraseCount = new Map();

  for (const v of videos) {
    // Decode HTML entities and clean title
    const title = v.title
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&quot;/g, '"')
      .replace(/[|\[\](){}#@!?.,;:"'\-_=+\/\\]/g, ' ')
      .toLowerCase();

    const words = title.split(/\s+/).filter((w) => w.length > 2 && !STOP_WORDS.has(w));

    // Extract 1-word, 2-word, and 3-word phrases
    for (let len = 1; len <= 3; len++) {
      for (let i = 0; i <= words.length - len; i++) {
        const phrase = words.slice(i, i + len).join(' ');
        // Skip if it's exactly the query
        if (phrase === query.toLowerCase()) continue;
        // Skip if it's just a single query word
        if (len === 1 && queryWords.includes(phrase)) continue;
        phraseCount.set(phrase, (phraseCount.get(phrase) || 0) + 1);
      }
    }
  }

  // Sort by frequency, require at least 2 occurrences for multi-word, 3 for single-word
  let suggestions = [...phraseCount.entries()]
    .filter(([phrase, count]) => {
      const wordCount = phrase.split(' ').length;
      if (wordCount === 1) return count >= 3;
      return count >= 2;
    })
    .sort((a, b) => b[1] - a[1]);

  // Prefer multi-word phrases and deduplicate (remove single words that are part of a multi-word phrase)
  const multiWordPhrases = suggestions.filter(([p]) => p.split(' ').length > 1).map(([p]) => p);
  suggestions = suggestions.filter(([phrase]) => {
    if (phrase.split(' ').length === 1) {
      // Skip single words already covered by a multi-word phrase
      return !multiWordPhrases.some((mp) => mp.includes(phrase));
    }
    return true;
  });

  // Combine with the original query to form new search suggestions
  const finalSuggestions = [];
  const seen = new Set();

  for (const [phrase] of suggestions) {
    // Create a suggestion by combining query context with the phrase
    let suggestion = phrase;

    // If phrase doesn't overlap with query words, prepend a query word for context
    const phraseWords = phrase.split(' ');
    const hasOverlap = phraseWords.some((w) => queryWords.includes(w));
    if (!hasOverlap && queryWords.length > 0) {
      suggestion = queryWords[0] + ' ' + phrase;
    }

    // Capitalize nicely
    suggestion = suggestion.split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

    if (seen.has(suggestion.toLowerCase())) continue;
    seen.add(suggestion.toLowerCase());
    finalSuggestions.push(suggestion);

    if (finalSuggestions.length >= 10) break;
  }

  return finalSuggestions;
}

function renderSuggestions(suggestions) {
  if (suggestions.length === 0) {
    els.suggestionsSection.classList.add('hidden');
    return;
  }

  els.suggestionsSection.classList.remove('hidden');
  els.suggestionsChips.innerHTML = suggestions
    .map((s, i) => `
      <button class="suggestion-chip" style="animation-delay: ${i * 0.06}s" data-query="${escapeHtml(s)}">
        ${escapeHtml(s)}<span class="chip-arrow">→</span>
      </button>
    `)
    .join('');

  // Attach click handlers
  els.suggestionsChips.querySelectorAll('.suggestion-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const newQuery = chip.dataset.query;
      els.searchInput.value = newQuery;
      els.searchForm.dispatchEvent(new Event('submit', { cancelable: true }));
    });
  });
}

// ===== CSV EXPORT =====
function exportToCSV() {
  const videos = state.filteredVideos;
  if (videos.length === 0) return;

  const headers = ['Tiêu đề', 'Kênh', 'URL', 'Lượt xem', 'Lượt thích', 'Bình luận', 'Tỷ lệ thích %', 'Tỷ lệ bình luận %', 'Ngày đăng'];
  const rows = videos.map((v) => [
    `"${v.title.replace(/"/g, '""')}"`,
    `"${v.channelTitle.replace(/"/g, '""')}"`,
    v.url,
    v.views,
    v.likes,
    v.comments,
    v.likeRatio.toFixed(2),
    v.commentRatio.toFixed(2),
    new Date(v.publishedAt).toISOString().split('T')[0],
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `yt-scout-results-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ===== HELPERS =====
function formatNumber(n) {
  return n.toLocaleString('en-US');
}

function formatCompact(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return n.toString();
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days === 1) return '1 ngày trước';
  return `${days} ngày trước`;
}

function getRatioClass(ratio) {
  if (ratio >= 10) return 'exceptional';
  if (ratio >= 6) return 'great';
  return 'good';
}

function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ===== START =====
init();
