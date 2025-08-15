'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';

interface Song {
  "Artist(s)": string;
  song: string;
  text: string;
  Length: string;
  emotion: string;
  Genre: string;
  Album: string;
  "Release Date": string | null;
  Key: string;
  Tempo: number;
  "Loudness (db)": number;
  "Time signature": string;
  Explicit: string;
  Popularity: string;
  Energy: string;
  Danceability: string;
  Positiveness: string;
  Speechiness: string;
  Liveness: string;
  Acousticness: string;
  Instrumentalness: string;
  "Good for Party": number;
  "Good for Work/Study": number;
  "Good for Relaxation/Meditation": number;
  "Good for Exercise": number;
  "Good for Running": number;
  "Good for Yoga/Stretching": number;
  "Good for Driving": number;
  "Good for Social Gatherings": number;
  "Good for Morning Routine": number;
  "Similar Songs": Array<{
    [key: string]: string | number;
  }>;
}

const ITEMS_PER_PAGE = 50;

export default function Home() {
  const [allSongs, setAllSongs] = useState<Song[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const [isExporting, setIsExporting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        const response = await fetch('/spotify-dataset.json');
        const text = await response.text();
        const lines = text.trim().split('\n');
        
        // Process in chunks to avoid blocking UI
        const chunkSize = 100;
        const songs: Song[] = [];
        
        for (let i = 0; i < lines.length; i += chunkSize) {
          const chunk = lines.slice(i, i + chunkSize);
          const parsedChunk = chunk.map(line => JSON.parse(line));
          songs.push(...parsedChunk);
          
          // Allow UI to update between chunks
          if (i % (chunkSize * 5) === 0) {
            await new Promise(resolve => setTimeout(resolve, 0));
          }
        }
        
        setAllSongs(songs);
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  // Memoized filtered songs
  const filteredSongs = useMemo(() => {
    return allSongs.filter(song => {
      const matchesSearch = searchTerm === '' || 
        song["Artist(s)"].toLowerCase().includes(searchTerm.toLowerCase()) ||
        song.song.toLowerCase().includes(searchTerm.toLowerCase()) ||
        song.Album.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesGenre = selectedGenre === '' || song.Genre === selectedGenre;
      
      return matchesSearch && matchesGenre;
    });
  }, [allSongs, searchTerm, selectedGenre]);

  // Memoized genres
  const genres = useMemo(() => {
    const uniqueGenres = [...new Set(allSongs.map(song => song.Genre))];
    return uniqueGenres.sort();
  }, [allSongs]);

  // Paginated songs
  const paginatedSongs = useMemo(() => {
    const startIndex = currentPage * ITEMS_PER_PAGE;
    return filteredSongs.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredSongs, currentPage]);

  const totalPages = Math.ceil(filteredSongs.length / ITEMS_PER_PAGE);

  const getUsageContexts = useCallback((song: Song) => {
    const contexts = [
      { key: 'Good for Party', label: 'Party' },
      { key: 'Good for Work/Study', label: 'Work/Study' },
      { key: 'Good for Relaxation/Meditation', label: 'Relaxation' },
      { key: 'Good for Exercise', label: 'Exercise' },
      { key: 'Good for Running', label: 'Running' },
      { key: 'Good for Yoga/Stretching', label: 'Yoga' },
      { key: 'Good for Driving', label: 'Driving' },
      { key: 'Good for Social Gatherings', label: 'Social' },
      { key: 'Good for Morning Routine', label: 'Morning' }
    ];
    return contexts.filter(context => song[context.key as keyof Song] === 1);
  }, []);

  const toggleRow = useCallback((globalIndex: number) => {
    setExpandedRows(prev => {
      const newExpanded = new Set(prev);
      if (newExpanded.has(globalIndex)) {
        newExpanded.delete(globalIndex);
      } else {
        newExpanded.add(globalIndex);
      }
      return newExpanded;
    });
  }, []);

  const exportData = useCallback(async () => {
    setIsExporting(true);
    
    try {
      const headers = [
        'Artist', 'Song', 'Album', 'Genre', 'Length', 'Emotion', 'Popularity',
        'Release Date', 'Key', 'Tempo', 'Energy', 'Danceability', 'Positiveness',
        'Liveness', 'Acousticness', 'Speechiness', 'Loudness', 'Time Signature',
        'Explicit', 'Instrumentalness', 'Lyrics', 'Good for Party', 'Good for Work/Study',
        'Good for Relaxation/Meditation', 'Good for Exercise', 'Good for Running',
        'Good for Yoga/Stretching', 'Good for Driving', 'Good for Social Gatherings',
        'Good for Morning Routine', 'Similar Songs'
      ];

      let csvContent = headers.join(',') + '\n';
      
      const chunkSize = 50;
      for (let i = 0; i < filteredSongs.length; i += chunkSize) {
        const chunk = filteredSongs.slice(i, i + chunkSize);
        
        for (const song of chunk) {
          const similarSongsStr = song['Similar Songs']
            .map(similar => {
              const values = Object.values(similar);
              return `${values[0]} - ${values[1]} (${(Number(values[2]) * 100).toFixed(1)}%)`;
            })
            .join('; ');

          const row = [
            song['Artist(s)'],
            song.song,
            song.Album,
            song.Genre,
            song.Length,
            song.emotion,
            song.Popularity,
            song['Release Date'] || 'N/A',
            song.Key,
            song.Tempo.toString(),
            song.Energy + '%',
            song.Danceability + '%',
            song.Positiveness + '%',
            song.Liveness + '%',
            song.Acousticness + '%',
            song.Speechiness + '%',
            song['Loudness (db)'].toString() + ' dB',
            song['Time signature'],
            song.Explicit,
            song.Instrumentalness + '%',
            '"' + song.text.substring(0, 100).replace(/"/g, '""') + '..."',
            song['Good for Party'].toString(),
            song['Good for Work/Study'].toString(),
            song['Good for Relaxation/Meditation'].toString(),
            song['Good for Exercise'].toString(),
            song['Good for Running'].toString(),
            song['Good for Yoga/Stretching'].toString(),
            song['Good for Driving'].toString(),
            song['Good for Social Gatherings'].toString(),
            song['Good for Morning Routine'].toString(),
            '"' + similarSongsStr.replace(/"/g, '""') + '"'
          ];

          csvContent += row.join(',') + '\n';
        }
        
        await new Promise(resolve => setTimeout(resolve, 0));
      }

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', 'spotify-data-export.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  }, [filteredSongs]);

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(0); 
  }, []);

  const handleGenreChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedGenre(e.target.value);
    setCurrentPage(0); 
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your music library...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white py-8 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-4">🎵 Spotify Music Analytics</h1>
            <p className="text-lg opacity-90 mb-6 ">Comprehensive Music Data Explorer</p>
             <p className="text-lg opacity-75 mt-5">
              Discover detailed insights, audio features, and recommendations for your favorite tracks
            </p>
            {/* Search and Filter Controls */}
            <div className="flex flex-col md:flex-row gap-4 justify-center items-center mb-6 ">
              <input
                type="text"
                placeholder="Search artists, songs, albums..."
                value={searchTerm}
                onChange={handleSearchChange}
                className="px-4 py-2 rounded-lg text-gray-900 w-full md:w-80 bg-white"
              />
              <select
                value={selectedGenre}
                onChange={handleGenreChange}
                className="px-4 py-2 rounded-lg text-gray-900 w-full md:w-48 bg-white"
              >
                <option value="">All Genres</option>
                {genres.map(genre => (
                  <option key={genre} value={genre}>{genre}</option>
                ))}
              </select>
              <button
                onClick={exportData}
                disabled={isExporting || filteredSongs.length === 0}
                className="bg-white text-purple-600 px-6 py-2 rounded-lg font-medium hover:bg-purple-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                {isExporting ? 'Exporting...' : '📥 Export CSV'}
              </button>
            </div>

            <div className="flex justify-center items-center gap-6 text-sm opacity-80">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                {filteredSongs.length} Songs {searchTerm || selectedGenre ? 'Found' : 'Total'}
              </span>
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 bg-yellow-400 rounded-full"></span>
                Page {currentPage + 1} of {totalPages}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {filteredSongs.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-500 text-lg">No songs found matching your criteria.</p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-lg shadow-lg overflow-hidden mb-6">
              {/* Table Header */}
              <div className="bg-gray-50 px-6 py-4 border-b">
                <div className="grid grid-cols-12 gap-4 text-sm font-semibold text-gray-700 uppercase tracking-wide">
                  <div className="col-span-3">Artist & Song</div>
                  <div className="col-span-2">Album</div>
                  <div className="col-span-2">Genre</div>
                  <div className="col-span-1">Length</div>
                  <div className="col-span-1">Emotion</div>
                  <div className="col-span-1">Popularity</div>
                  <div className="col-span-1">Release Date</div>
                  <div className="col-span-1">Details</div>
                </div>
              </div>

              {/* Table Body */}
              <div className="divide-y divide-gray-200">
                {paginatedSongs.map((song, pageIndex) => {
                  const globalIndex = currentPage * ITEMS_PER_PAGE + pageIndex;
                  return (
                    <div key={globalIndex} className="hover:bg-gray-50 transition-colors">
                      {/* Main Row */}
                      <div 
                        className="px-6 py-4 cursor-pointer"
                        onClick={() => toggleRow(globalIndex)}
                      >
                        <div className="grid grid-cols-12 gap-4 items-center">
                          <div className="col-span-3">
                            <div className="font-medium text-gray-900">{song["Artist(s)"]}</div>
                            <div className="text-sm text-gray-600">{song.song}</div>
                          </div>
                          <div className="col-span-2 text-sm text-gray-600 truncate">
                            {song.Album}
                          </div>
                          <div className="col-span-2">
                            <span className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                              {song.Genre}
                            </span>
                          </div>
                          <div className="col-span-1 text-sm text-gray-600">
                            {song.Length}
                          </div>
                          <div className="col-span-1">
                            <span className={`inline-block text-xs px-2 py-1 rounded-full whitespace-nowrap ${
                              song.emotion === 'joy' ? 'bg-green-100 text-green-800' :
                              song.emotion === 'sadness' ? 'bg-blue-100 text-blue-800' :
                              song.emotion === 'anger' ? 'bg-red-100 text-red-800' :
                              song.emotion === 'fear' ? 'bg-purple-100 text-purple-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {song.emotion}
                            </span>
                          </div>
                          <div className="col-span-1 text-sm text-gray-600">
                            {song.Popularity}
                          </div>
                          <div className="col-span-1 text-sm text-gray-600">
                            {song["Release Date"] || 'N/A'}
                          </div>
                          <div className="col-span-1">
                            <button className="text-purple-600 hover:text-purple-800 text-sm font-medium">
                              {expandedRows.has(globalIndex) ? '▼ Hide' : '▶ Show'}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Expanded Row */}
                      {expandedRows.has(globalIndex) && (
                        <div className="px-6 pb-6 bg-gray-50">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Lyrics */}
                            <div className="space-y-3">
                              <h3 className="font-semibold text-gray-900">📝 Lyrics</h3>
                              <div className="bg-white p-4 rounded-lg border text-sm text-gray-700 max-h-64 overflow-y-auto">
                                {song.text.split('\n').map((line, lineIndex) => (
                                  <p key={lineIndex} className="mb-1">{line}</p>
                                ))}
                              </div>
                            </div>

                            {/* Audio Features */}
                            <div className="space-y-3">
                              <h3 className="font-semibold text-gray-900">🎵 Audio Features</h3>
                              <div className="bg-white p-4 rounded-lg border">
                                <div className="grid grid-cols-2 gap-3 text-sm text-gray-700">
                                  <div><span className="font-medium text-gray-900">Key:</span> {song.Key}</div>
                                  <div><span className="font-medium text-gray-900">Tempo:</span> {song.Tempo.toFixed(1)}</div>
                                  <div><span className="font-medium text-gray-900">Energy:</span> {song.Energy}%</div>
                                  <div><span className="font-medium text-gray-900">Danceability:</span> {song.Danceability}%</div>
                                  <div><span className="font-medium text-gray-900">Positiveness:</span> {song.Positiveness}%</div>
                                  <div><span className="font-medium text-gray-900">Liveness:</span> {song.Liveness}%</div>
                                  <div><span className="font-medium text-gray-900">Acousticness:</span> {song.Acousticness}%</div>
                                  <div><span className="font-medium text-gray-900">Speechiness:</span> {song.Speechiness}%</div>
                                  <div><span className="font-medium text-gray-900">Loudness:</span> {song["Loudness (db)"].toFixed(2)} dB</div>
                                  <div><span className="font-medium text-gray-900">Time Sig:</span> {song["Time signature"]}</div>
                                  <div><span className="font-medium text-gray-900">Explicit:</span> {song.Explicit}</div>
                                  <div><span className="font-medium text-gray-900">Instrumental:</span> {song.Instrumentalness}%</div>
                                </div>
                              </div>
                            </div>

                            {/* Usage Context */}
                            <div className="space-y-3">
                              <h3 className="font-semibold text-gray-900">🎯 Good For</h3>
                              <div className="bg-white p-4 rounded-lg border">
                                <div className="flex flex-wrap gap-2">
                                  {getUsageContexts(song).map((context) => (
                                    <span key={context.key} className="bg-green-100 text-green-800 text-xs px-3 py-1 rounded-full">
                                      {context.label}
                                    </span>
                                  ))}
                                  {getUsageContexts(song).length === 0 && (
                                    <span className="text-gray-500 text-sm">No specific recommendations</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Similar Songs */}
                            <div className="space-y-3">
                              <h3 className="font-semibold text-gray-900">🔗 Similar Songs</h3>
                              <div className="bg-white p-4 rounded-lg border">
                                <div className="space-y-2">
                                  {song["Similar Songs"].map((similar, simIndex) => (
                                    <div key={simIndex} className="flex justify-between items-center text-sm">
                                      <div>
                                        <div className="font-medium">{Object.values(similar)[0]}</div>
                                        <div className="text-gray-600">{Object.values(similar)[1]}</div>
                                      </div>
                                      <div className="text-purple-600 font-medium">
                                        {(Number(Object.values(similar)[2]) * 100).toFixed(1)}%
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-4 text-black">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))}
                  disabled={currentPage === 0}
                  className="px-4 py-2 bg-white border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                
                <div className="flex gap-2">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i;
                    } else if (currentPage < 3) {
                      pageNum = i;
                    } else if (currentPage >= totalPages - 3) {
                      pageNum = totalPages - 5 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`px-3 py-2 rounded-lg ${
                          currentPage === pageNum
                            ? 'bg-purple-600 text-white'
                            : 'bg-white border hover:bg-gray-50'
                        }`}
                      >
                        {pageNum + 1}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1))}
                  disabled={currentPage === totalPages - 1}
                  className="px-4 py-2 bg-white border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}