import express from 'express';
import { createServer as createViteServer } from 'vite';
import ytdl from '@distube/ytdl-core';
import cors from 'cors';
import path from 'path';
import cp from 'child_process';
import ffmpeg from 'ffmpeg-static';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  app.post('/api/info', async (req, res) => {
    try {
      const { url } = req.body;
      if (!ytdl.validateURL(url)) {
        return res.status(400).json({ error: 'Invalid YouTube URL' });
      }

      const info = await ytdl.getInfo(url);
      
      const formats = info.formats;
      const qualities = new Set<string>();
      
      formats.forEach(format => {
        if (format.qualityLabel) {
          qualities.add(format.qualityLabel);
        }
      });

      const sortedQualities = Array.from(qualities).sort((a, b) => {
        const resA = parseInt(a);
        const resB = parseInt(b);
        return resB - resA;
      });

      // Filter to only include requested qualities if they exist, or just return all available
      const requestedQualities = ['1080p', '1080p60', '720p', '720p60', '480p', '360p'];
      const availableRequestedQualities = sortedQualities.filter(q => requestedQualities.includes(q) || requestedQualities.some(rq => q.startsWith(rq.replace('p', ''))));

      res.json({
        title: info.videoDetails.title,
        thumbnail: info.videoDetails.thumbnails[info.videoDetails.thumbnails.length - 1].url,
        qualities: availableRequestedQualities.length > 0 ? availableRequestedQualities : sortedQualities,
      });
    } catch (error) {
      console.error('Error fetching info:', error);
      res.status(500).json({ error: 'Failed to fetch video info' });
    }
  });

  app.get('/api/download', async (req, res) => {
    try {
      const { url, quality } = req.query;
      if (!url || typeof url !== 'string' || !ytdl.validateURL(url)) {
        return res.status(400).send('Invalid YouTube URL');
      }

      const info = await ytdl.getInfo(url);
      const title = info.videoDetails.title.replace(/[^\w\s]/gi, '');

      res.header('Content-Disposition', `attachment; filename="${title}.mp4"`);
      res.header('Content-Type', 'video/mp4');

      const combinedFormat = ytdl.chooseFormat(info.formats, { filter: format => format.qualityLabel === quality && format.hasAudio && format.hasVideo });
      
      if (combinedFormat) {
          ytdl(url, { format: combinedFormat }).pipe(res);
          return;
      }

      const videoFormat = ytdl.chooseFormat(info.formats, { quality: 'highestvideo', filter: format => format.qualityLabel === quality });
      const audioFormat = ytdl.chooseFormat(info.formats, { quality: 'highestaudio' });

      if (videoFormat && audioFormat && ffmpeg) {
        const audio = ytdl(url, { format: audioFormat });
        const video = ytdl(url, { format: videoFormat });

        const ffmpegProcess = cp.spawn(ffmpeg, [
            '-loglevel', '8', '-hide_banner',
            '-i', 'pipe:3',
            '-i', 'pipe:4',
            '-map', '0:a',
            '-map', '1:v',
            '-c:v', 'copy',
            '-c:a', 'aac',
            '-f', 'mp4',
            '-movflags', 'frag_keyframe+empty_moov',
            'pipe:5'
        ], {
            windowsHide: true,
            stdio: [
                'inherit', 'inherit', 'inherit',
                'pipe', 'pipe', 'pipe'
            ]
        });

        audio.pipe(ffmpegProcess.stdio[3] as any);
        video.pipe(ffmpegProcess.stdio[4] as any);
        (ffmpegProcess.stdio[5] as any).pipe(res);

        ffmpegProcess.on('error', (err) => {
            console.error('FFmpeg error:', err);
            if (!res.headersSent) res.status(500).send('Error merging video and audio');
        });
      } else {
         ytdl(url, { filter: 'audioandvideo' }).pipe(res);
      }

    } catch (error) {
      console.error('Download error:', error);
      if (!res.headersSent) {
        res.status(500).send('Failed to download video');
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
