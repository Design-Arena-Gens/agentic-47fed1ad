'use client'

import { useState, useRef, useEffect } from 'react'
import { Play, Pause, SkipForward, Upload, Plus, Trash2, Volume2 } from 'lucide-react'

interface Song {
  id: string
  name: string
  url: string
  type: 'youtube' | 'file'
  duration?: number
}

export default function Home() {
  const [queue, setQueue] = useState<Song[]>([])
  const [uploadedSongs, setUploadedSongs] = useState<Song[]>([])
  const [currentSong, setCurrentSong] = useState<Song | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.7)

  const audioRef = useRef<HTMLAudioElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume
    }
  }, [volume])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const updateTime = () => setCurrentTime(audio.currentTime)
    const updateDuration = () => setDuration(audio.duration)
    const handleEnded = () => playNext()

    audio.addEventListener('timeupdate', updateTime)
    audio.addEventListener('loadedmetadata', updateDuration)
    audio.addEventListener('ended', handleEnded)

    return () => {
      audio.removeEventListener('timeupdate', updateTime)
      audio.removeEventListener('loadedmetadata', updateDuration)
      audio.removeEventListener('ended', handleEnded)
    }
  }, [queue])

  const extractYoutubeId = (url: string): string | null => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/,
      /youtube\.com\/embed\/([^&\s]+)/
    ]

    for (const pattern of patterns) {
      const match = url.match(pattern)
      if (match) return match[1]
    }
    return null
  }

  const addYoutubeToQueue = () => {
    if (!youtubeUrl.trim()) return

    const videoId = extractYoutubeId(youtubeUrl)
    if (!videoId) {
      alert('Invalid YouTube URL')
      return
    }

    const newSong: Song = {
      id: Date.now().toString(),
      name: `YouTube Video ${videoId}`,
      url: youtubeUrl,
      type: 'youtube'
    }

    setQueue([...queue, newSong])
    setYoutubeUrl('')

    if (!currentSong) {
      playFromQueue(newSong)
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return

    Array.from(files).forEach(file => {
      if (file.type.startsWith('audio/')) {
        const url = URL.createObjectURL(file)
        const newSong: Song = {
          id: Date.now().toString() + Math.random(),
          name: file.name,
          url: url,
          type: 'file'
        }
        setUploadedSongs(prev => [...prev, newSong])
      }
    })

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const addToQueue = (song: Song) => {
    const queuedSong = { ...song, id: Date.now().toString() + Math.random() }
    setQueue([...queue, queuedSong])

    if (!currentSong) {
      playFromQueue(queuedSong)
    }
  }

  const playFromQueue = (song: Song) => {
    setCurrentSong(song)
    setQueue(queue.filter(s => s.id !== song.id))

    if (song.type === 'file' && audioRef.current) {
      audioRef.current.src = song.url
      audioRef.current.play()
      setIsPlaying(true)
    } else if (song.type === 'youtube') {
      setIsPlaying(true)
    }
  }

  const togglePlayPause = () => {
    if (!audioRef.current || !currentSong) return

    if (isPlaying) {
      audioRef.current.pause()
    } else {
      audioRef.current.play()
    }
    setIsPlaying(!isPlaying)
  }

  const playNext = () => {
    if (queue.length > 0) {
      playFromQueue(queue[0])
    } else {
      setCurrentSong(null)
      setIsPlaying(false)
      setCurrentTime(0)
      setDuration(0)
    }
  }

  const removeFromQueue = (id: string) => {
    setQueue(queue.filter(s => s.id !== id))
  }

  const removeUploadedSong = (id: string) => {
    const song = uploadedSongs.find(s => s.id === id)
    if (song && song.url.startsWith('blob:')) {
      URL.revokeObjectURL(song.url)
    }
    setUploadedSongs(uploadedSongs.filter(s => s.id !== id))
  }

  const formatTime = (time: number) => {
    if (isNaN(time)) return '0:00'
    const mins = Math.floor(time / 60)
    const secs = Math.floor(time % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="flex h-screen bg-[#18191c]">
      {/* Sidebar - Queue */}
      <div className="w-80 bg-[#2f3136] flex flex-col">
        <div className="p-4 border-b border-[#202225]">
          <h2 className="text-xl font-bold text-white">Queue</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {queue.length === 0 ? (
            <p className="text-gray-400 text-sm">No songs in queue</p>
          ) : (
            queue.map((song, index) => (
              <div
                key={song.id}
                className="bg-[#202225] p-3 rounded flex items-center justify-between hover:bg-[#292b2f] transition"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {index + 1}. {song.name}
                  </p>
                  <p className="text-xs text-gray-400 capitalize">{song.type}</p>
                </div>
                <button
                  onClick={() => removeFromQueue(song.id)}
                  className="ml-2 p-1 hover:bg-red-500/20 rounded text-red-400"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Now Playing */}
        <div className="bg-[#202225] p-6 border-b border-[#18191c]">
          <h1 className="text-2xl font-bold text-white mb-4">Now Playing</h1>
          {currentSong ? (
            <div className="bg-[#2f3136] p-6 rounded-lg">
              <h3 className="text-xl font-semibold text-white mb-2">{currentSong.name}</h3>
              <p className="text-sm text-gray-400 mb-4 capitalize">{currentSong.type} track</p>

              {currentSong.type === 'file' && (
                <>
                  <div className="flex items-center gap-2 mb-4">
                    <span className="text-xs text-gray-400">{formatTime(currentTime)}</span>
                    <div className="flex-1 h-2 bg-[#18191c] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#5865f2] transition-all"
                        style={{ width: `${(currentTime / duration) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-400">{formatTime(duration)}</span>
                  </div>

                  <div className="flex items-center gap-4">
                    <button
                      onClick={togglePlayPause}
                      className="bg-[#5865f2] hover:bg-[#4752c4] text-white p-3 rounded-full transition"
                    >
                      {isPlaying ? <Pause size={24} /> : <Play size={24} />}
                    </button>
                    <button
                      onClick={playNext}
                      className="bg-[#4f545c] hover:bg-[#5865f2] text-white p-3 rounded-full transition"
                    >
                      <SkipForward size={24} />
                    </button>
                    <div className="flex items-center gap-2 ml-auto">
                      <Volume2 size={20} className="text-gray-400" />
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={volume}
                        onChange={(e) => setVolume(parseFloat(e.target.value))}
                        className="w-24"
                      />
                    </div>
                  </div>
                </>
              )}

              {currentSong.type === 'youtube' && (
                <div className="aspect-video bg-black rounded">
                  <iframe
                    width="100%"
                    height="100%"
                    src={`https://www.youtube.com/embed/${extractYoutubeId(currentSong.url)}?autoplay=1`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="rounded"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="bg-[#2f3136] p-12 rounded-lg text-center">
              <p className="text-gray-400">No song currently playing</p>
            </div>
          )}
        </div>

        {/* Add to Queue Section */}
        <div className="p-6 border-b border-[#18191c] bg-[#202225]">
          <h2 className="text-xl font-bold text-white mb-4">Add to Queue</h2>

          {/* YouTube URL Input */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              YouTube URL
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addYoutubeToQueue()}
                placeholder="Paste YouTube URL here..."
                className="flex-1 bg-[#2f3136] text-white px-4 py-2 rounded border border-[#18191c] focus:border-[#5865f2] outline-none"
              />
              <button
                onClick={addYoutubeToQueue}
                className="bg-[#5865f2] hover:bg-[#4752c4] text-white px-4 py-2 rounded flex items-center gap-2 transition"
              >
                <Plus size={20} />
                Add
              </button>
            </div>
          </div>

          {/* File Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Upload Audio Files
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-[#4f545c] hover:bg-[#5865f2] text-white px-4 py-2 rounded flex items-center gap-2 transition"
            >
              <Upload size={20} />
              Upload Files
            </button>
          </div>
        </div>

        {/* Uploaded Songs Library */}
        <div className="flex-1 overflow-y-auto p-6">
          <h2 className="text-xl font-bold text-white mb-4">Uploaded Songs</h2>
          {uploadedSongs.length === 0 ? (
            <p className="text-gray-400">No uploaded songs yet</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {uploadedSongs.map(song => (
                <div
                  key={song.id}
                  className="bg-[#2f3136] p-4 rounded-lg hover:bg-[#36393f] transition cursor-pointer group"
                >
                  <div className="flex flex-col h-full">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate mb-1">
                          {song.name}
                        </p>
                      </div>
                      <button
                        onClick={() => removeUploadedSong(song.id)}
                        className="ml-2 p-1 opacity-0 group-hover:opacity-100 hover:bg-red-500/20 rounded text-red-400 transition"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <button
                      onClick={() => addToQueue(song)}
                      className="mt-auto bg-[#5865f2] hover:bg-[#4752c4] text-white px-3 py-2 rounded text-sm flex items-center justify-center gap-2 transition"
                    >
                      <Play size={16} />
                      Play
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Hidden Audio Element */}
      <audio ref={audioRef} />
    </div>
  )
}
