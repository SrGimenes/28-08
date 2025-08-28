import React from "react";
import { SessionStatus } from "@/app/types";

interface BottomToolbarProps {
  sessionStatus: SessionStatus;
  onToggleConnection: () => void;
  isPTTActive: boolean;
  setIsPTTActive: (val: boolean) => void;
  isPTTUserSpeaking: boolean;
  handleTalkButtonDown: () => void;
  handleTalkButtonUp: () => void;
  isEventsPaneExpanded: boolean;
  setIsEventsPaneExpanded: (val: boolean) => void;
  isAudioPlaybackEnabled: boolean;
  setIsAudioPlaybackEnabled: (val: boolean) => void;
  codec: string;
  onCodecChange: (newCodec: string) => void;
}

function BottomToolbar({
  sessionStatus,
  onToggleConnection,
  isPTTActive,
  setIsPTTActive,
  isPTTUserSpeaking,
  handleTalkButtonDown,
  handleTalkButtonUp,
  isEventsPaneExpanded,
  setIsEventsPaneExpanded,
  isAudioPlaybackEnabled,
  setIsAudioPlaybackEnabled,
  codec,
  onCodecChange,
}: BottomToolbarProps) {
  const isConnected = sessionStatus === "CONNECTED";
  const isConnecting = sessionStatus === "CONNECTING";

  const handleCodecChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newCodec = e.target.value;
    onCodecChange(newCodec);
  };

  function getConnectionButtonLabel() {
    if (isConnected) return "Disconnect";
    if (isConnecting) return "Connecting...";
    return "Connect";
  }

  function getConnectionButtonClasses() {
    const baseClasses = "text-white text-base p-2 w-36 rounded-md h-full";
    const cursorClass = isConnecting ? "cursor-not-allowed" : "cursor-pointer";

    if (isConnected) {
      // Connected -> label "Disconnect" -> red
      return `bg-red-600 hover:bg-red-700 ${cursorClass} ${baseClasses}`;
    }
    // Disconnected or connecting -> label is either "Connect" or "Connecting" -> black
    return `bg-indigo-500 hover:bg-indigo-800 ${cursorClass} ${baseClasses}`;
  }

  return (
    <div className="bg-white border-t border-gray-200 shadow-lg p-4">
      <div className="flex flex-row items-center justify-center gap-x-8 max-w-6xl mx-auto">
        {/* Connection Button */}
        <button
          onClick={onToggleConnection}
          className={getConnectionButtonClasses()}
          disabled={isConnecting}
        >
          {getConnectionButtonLabel()}
        </button>

        {/* Push to Talk Section */}
        <div className="flex flex-row items-center gap-3 bg-gray-50 px-4 py-3 rounded-xl border border-gray-200">
          <div className="flex items-center gap-2">
            <input
              id="push-to-talk"
              type="checkbox"
              checked={isPTTActive}
              onChange={(e) => setIsPTTActive(e.target.checked)}
              disabled={!isConnected}
              className="w-4 h-4 text-indigo-600 bg-gray-100 border-gray-300 rounded focus:ring-indigo-500 focus:ring-2 disabled:opacity-50"
            />
            <label
              htmlFor="push-to-talk"
              className="text-sm font-medium text-gray-700 cursor-pointer select-none"
            >
              Push to talk
            </label>
          </div>
          
          <button
            onMouseDown={handleTalkButtonDown}
            onMouseUp={handleTalkButtonUp}
            onTouchStart={handleTalkButtonDown}
            onTouchEnd={handleTalkButtonUp}
            disabled={!isPTTActive}
            className={`
              px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 border
              ${isPTTUserSpeaking 
                ? "bg-red-100 border-red-300 text-red-700 shadow-md" 
                : isPTTActive 
                  ? "bg-indigo-100 border-indigo-300 text-indigo-700 hover:bg-indigo-200" 
                  : "bg-gray-100 border-gray-300 text-gray-400 cursor-not-allowed"
              }
            `}
          >
            {isPTTUserSpeaking ? "🎤 Recording" : "Talk"}
          </button>
        </div>

        {/* Audio Playback Toggle */}
        <div className="flex flex-row items-center gap-2 bg-gray-50 px-4 py-3 rounded-xl border border-gray-200">
          <input
            id="audio-playback"
            type="checkbox"
            checked={isAudioPlaybackEnabled}
            onChange={(e) => setIsAudioPlaybackEnabled(e.target.checked)}
            disabled={!isConnected}
            className="w-4 h-4 text-indigo-600 bg-gray-100 border-gray-300 rounded focus:ring-indigo-500 focus:ring-2 disabled:opacity-50"
          />
          <label
            htmlFor="audio-playback"
            className="text-sm font-medium text-gray-700 cursor-pointer select-none"
          >
            🔊 Audio playback
          </label>
        </div>

        {/* Logs Toggle */}
        <div className="flex flex-row items-center gap-2 bg-gray-50 px-4 py-3 rounded-xl border border-gray-200">
          <input
            id="logs"
            type="checkbox"
            checked={isEventsPaneExpanded}
            onChange={(e) => setIsEventsPaneExpanded(e.target.checked)}
            className="w-4 h-4 text-indigo-600 bg-gray-100 border-gray-300 rounded focus:ring-indigo-500 focus:ring-2"
          />
          <label 
            htmlFor="logs" 
            className="text-sm font-medium text-gray-700 cursor-pointer select-none"
          >
            📋 Logs
          </label>
        </div>

        {/* Codec Selector */}

        {/*
          Codec selector – Lets you force the WebRTC track to use 8 kHz 
          PCMU/PCMA so you can preview how the agent will sound 
          (and how ASR/VAD will perform) when accessed via a 
          phone network.  Selecting a codec reloads the page with ?codec=...
          which our App-level logic picks up and applies via a WebRTC monkey
          patch (see codecPatch.ts).
        */}
        
        <div className="flex flex-row items-center gap-3 bg-gray-50 px-4 py-3 rounded-xl border border-gray-200">
          <label className="text-sm font-medium text-gray-700 whitespace-nowrap">
            🎵 Codec:
          </label>
          <div className="relative">
            <select
              id="codec-select"
              value={codec}
              onChange={handleCodecChange}
              className="appearance-none bg-white border border-gray-300 rounded-lg px-3 py-2 pr-8 text-sm font-medium text-gray-700 cursor-pointer hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-200 min-w-[130px]"
            >
              <option value="opus">Opus (48 kHz)</option>
              <option value="pcmu">PCMU (8 kHz)</option>
              <option value="pcma">PCMA (8 kHz)</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-gray-500">
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 10.44l3.71-3.21a.75.75 0 111.04 1.08l-4.25 3.65a.75.75 0 01-1.04 0L5.21 8.27a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BottomToolbar;
