/**
 * Music search utility connecting to the iTunes Search API.
 * Gracefully handles timeout and offline states by returning fallback local assets/data.
 */

const FALLBACK_SONGS = {
  "chill lofi beats": [
    {
      previewUrl: "",
      title: "Lofi Study Session",
      artist: "Chill Beats Co.",
      artworkUrl: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=100&h=100&fit=crop"
    },
    {
      previewUrl: "",
      title: "Midnight Coffee",
      artist: "Sleepy Head",
      artworkUrl: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=100&h=100&fit=crop"
    }
  ],
  "romantic sax": [
    {
      previewUrl: "",
      title: "Careless Whispers (Sax Cover)",
      artist: "Smooth Sax Lounge",
      artworkUrl: "https://images.unsplash.com/photo-1511192336575-5a79af67a629?w=100&h=100&fit=crop"
    },
    {
      previewUrl: "",
      title: "Sweet Acoustic Melody",
      artist: "Romantic Duos",
      artworkUrl: "https://images.unsplash.com/photo-1511192336575-5a79af67a629?w=100&h=100&fit=crop"
    }
  ],
  "high tempo electronic": [
    {
      previewUrl: "",
      title: "Neon Rave Beats",
      artist: "Cyber Synth",
      artworkUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=100&h=100&fit=crop"
    },
    {
      previewUrl: "",
      title: "Electro Speedster",
      artist: "Bass Drop Project",
      artworkUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=100&h=100&fit=crop"
    }
  ],
  "happy pop": [
    {
      previewUrl: "",
      title: "Groovy Sunshine",
      artist: "The Sunshines",
      artworkUrl: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=100&h=100&fit=crop"
    },
    {
      previewUrl: "",
      title: "Dance Tonight",
      artist: "Pop Party",
      artworkUrl: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=100&h=100&fit=crop"
    }
  ]
};

function getFallbackSongs(searchTerm) {
  const normalized = searchTerm.toLowerCase();
  for (const [key, list] of Object.entries(FALLBACK_SONGS)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return list;
    }
  }
  // Generic fallback if no matches found
  return [
    {
      previewUrl: "",
      title: "WrapChat Theme Song",
      artist: "WrapChat Band",
      artworkUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=100&h=100&fit=crop"
    }
  ];
}

/**
 * Searches songs on iTunes based on search term.
 * Supports timeout limit (default: 8000ms) and returns fallbacks on network issues/timeouts.
 * 
 * @param {string} searchTerm Search term (e.g. vibe search terms)
 * @param {number} timeoutMs Timeout limit in milliseconds
 * @returns {Promise<Array<{ previewUrl: string, title: string, artist: string, artworkUrl: string }>>}
 */
export async function fetchMusicForVibe(searchTerm, timeoutMs = 8000) {
  if (!searchTerm) {
    return getFallbackSongs("");
  }

  const url = `https://itunes.apple.com/search?media=music&entity=song&term=${encodeURIComponent(searchTerm)}`;
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(id);

    if (!response.ok) {
      throw new Error(`iTunes search returned status: ${response.status}`);
    }

    const data = await response.json();
    if (!data || !Array.isArray(data.results) || data.results.length === 0) {
      return getFallbackSongs(searchTerm);
    }

    return data.results.slice(0, 10).map(track => ({
      previewUrl: track.previewUrl || "",
      title: track.trackName || "Unknown Track",
      artist: track.artistName || "Unknown Artist",
      artworkUrl: track.artworkUrl100 || track.artworkUrl60 || ""
    }));

  } catch (error) {
    clearTimeout(id);
    console.warn(`fetchMusicForVibe failed for term "${searchTerm}". Returning fallbacks.`, error);
    return getFallbackSongs(searchTerm);
  }
}
/**
 * Convenience wrapper: fetches vibe music and returns a single ready-to-use
 * music object with the field names expected by WrappedStories.
 *
 * @param {string} searchTerm
 * @returns {Promise<{ songName: string, artistName: string, artworkUrl: string|null, previewUrl: string|null }>}
 */
export async function fetchVibeMusic(searchTerm) {
  const tracks = await fetchMusicForVibe(searchTerm);
  // Pick a random track from the top results for variety
  const track = tracks[Math.floor(Math.random() * Math.min(tracks.length, 5))];
  return {
    songName:   track?.title      || 'WrapChat Theme',
    artistName: track?.artist     || 'WrapChat Band',
    artworkUrl: track?.artworkUrl || null,
    previewUrl: track?.previewUrl || null,
  };
}
