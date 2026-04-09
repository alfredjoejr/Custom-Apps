import { useState } from 'react';
import { Download, Search, Loader2, Youtube, ChevronDown } from 'lucide-react';
import { cn } from './lib/utils';

interface VideoInfo {
  title: string;
  thumbnail: string;
  qualities: string[];
}

export default function App() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null);
  const [selectedQuality, setSelectedQuality] = useState<string>('');
  const [isDownloading, setIsDownloading] = useState(false);

  const fetchVideoInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;

    setLoading(true);
    setError('');
    setVideoInfo(null);

    try {
      const response = await fetch('/api/info', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch video info');
      }

      setVideoInfo(data);
      if (data.qualities && data.qualities.length > 0) {
        setSelectedQuality(data.qualities[0]);
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!url || !selectedQuality) return;
    
    setIsDownloading(true);
    
    // Create a temporary link to trigger the download
    const downloadUrl = `/api/download?url=${encodeURIComponent(url)}&quality=${encodeURIComponent(selectedQuality)}`;
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = '';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    // Reset downloading state after a short delay since we can't easily track when the browser finishes downloading
    setTimeout(() => {
      setIsDownloading(false);
    }, 3000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8">
      {/* Glass Container */}
      <div className="w-full max-w-xl relative">
        {/* Decorative blur blobs behind the container */}
        <div className="absolute -top-20 -left-20 w-64 h-64 bg-purple-500/30 rounded-full mix-blend-screen filter blur-[80px] opacity-70 animate-blob"></div>
        <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-blue-500/30 rounded-full mix-blend-screen filter blur-[80px] opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-64 h-64 bg-pink-500/30 rounded-full mix-blend-screen filter blur-[80px] opacity-70 animate-blob animation-delay-4000"></div>

        <div className="relative bg-white/10 backdrop-blur-2xl border border-white/20 rounded-[2.5rem] shadow-2xl p-8 sm:p-10 overflow-hidden">
          {/* Inner subtle glow */}
          <div className="absolute inset-0 bg-gradient-to-tr from-white/5 to-transparent pointer-events-none rounded-[2.5rem]"></div>

          <div className="relative z-10 flex flex-col items-center text-center mb-10">
            <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mb-6 shadow-inner border border-white/10">
              <Youtube className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white mb-2">
              iDownloader
            </h1>
            <p className="text-white/60 text-sm sm:text-base">
              Download YouTube videos in high quality.
            </p>
          </div>

          <form onSubmit={fetchVideoInfo} className="relative z-10 mb-8">
            <div className="relative flex items-center">
              <div className="absolute left-4 text-white/50">
                <Search className="w-5 h-5" />
              </div>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Paste YouTube link here..."
                className="w-full bg-black/20 border border-white/10 rounded-2xl py-4 pl-12 pr-32 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/30 transition-all shadow-inner"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="absolute right-2 bg-white/20 hover:bg-white/30 text-white px-5 py-2 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Search'}
              </button>
            </div>
          </form>

          {error && (
            <div className="relative z-10 bg-red-500/20 border border-red-500/30 text-red-200 px-4 py-3 rounded-xl mb-8 text-sm text-center">
              {error}
            </div>
          )}

          {videoInfo && (
            <div className="relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="bg-black/20 border border-white/10 rounded-3xl p-5 flex flex-col sm:flex-row gap-6 items-center sm:items-start">
                <div className="w-full sm:w-48 shrink-0 rounded-2xl overflow-hidden border border-white/10 shadow-lg relative aspect-video">
                  <img
                    src={videoInfo.thumbnail}
                    alt={videoInfo.title}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                
                <div className="flex-1 w-full flex flex-col justify-between h-full py-1">
                  <h3 className="text-white font-medium line-clamp-2 mb-4 text-lg">
                    {videoInfo.title}
                  </h3>
                  
                  <div className="space-y-4">
                    <div className="relative">
                      <select
                        value={selectedQuality}
                        onChange={(e) => setSelectedQuality(e.target.value)}
                        className="w-full appearance-none bg-white/10 border border-white/20 rounded-xl py-3 pl-4 pr-10 text-white focus:outline-none focus:ring-2 focus:ring-white/30 transition-all cursor-pointer"
                      >
                        {videoInfo.qualities.map((q) => (
                          <option key={q} value={q} className="bg-slate-800 text-white">
                            {q}
                          </option>
                        ))}
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-white/60">
                        <ChevronDown className="w-5 h-5" />
                      </div>
                    </div>

                    <button
                      onClick={handleDownload}
                      disabled={isDownloading || !selectedQuality}
                      className="w-full bg-white text-black hover:bg-white/90 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-lg"
                    >
                      {isDownloading ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Starting Download...
                        </>
                      ) : (
                        <>
                          <Download className="w-5 h-5" />
                          Download Video
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
