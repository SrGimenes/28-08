"use-client";

import React, { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { TranscriptItem } from "@/app/types";
import Image from "next/image";
import { useTranscript } from "@/app/contexts/TranscriptContext";
import { DownloadIcon, ClipboardCopyIcon } from "@radix-ui/react-icons";
import { GuardrailChip } from "./GuardrailChip";

export interface TranscriptProps {
  userText: string;
  setUserText: (val: string) => void;
  onSendMessage: () => void;
  canSend: boolean;
  downloadRecording: () => void;
}

function Transcript({
  userText,
  setUserText,
  onSendMessage,
  canSend,
  downloadRecording,
}: TranscriptProps) {
  const { transcriptItems, toggleTranscriptItemExpand } = useTranscript();
  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const [prevLogs, setPrevLogs] = useState<TranscriptItem[]>([]);
  const [justCopied, setJustCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  function scrollToBottom() {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }

  useEffect(() => {
    const hasNewMessage = transcriptItems.length > prevLogs.length;
    const hasUpdatedMessage = transcriptItems.some((newItem, index) => {
      const oldItem = prevLogs[index];
      return (
        oldItem &&
        (newItem.title !== oldItem.title || newItem.data !== oldItem.data)
      );
    });

    if (hasNewMessage || hasUpdatedMessage) {
      scrollToBottom();
    }

    setPrevLogs(transcriptItems);
  }, [transcriptItems]);

  // Autofocus on text box input on load
  useEffect(() => {
    if (canSend && inputRef.current) {
      inputRef.current.focus();
    }
  }, [canSend]);

  const handleCopyTranscript = async () => {
    if (!transcriptRef.current) return;
    try {
      await navigator.clipboard.writeText(transcriptRef.current.innerText);
      setJustCopied(true);
      setTimeout(() => setJustCopied(false), 1500);
    } catch (error) {
      console.error("Failed to copy transcript:", error);
    }
  };

  return (
    <div className="flex flex-col flex-1 bg-white min-h-0 rounded-xl">
      <div className="flex flex-col flex-1 min-h-0">
        <div className="flex items-center justify-between px-6 py-4 sticky top-0 z-10 bg-white border-b border-gray-100 shadow-sm backdrop-blur-sm">
          <h2 className="text-lg font-semibold text-gray-900">Transcript</h2>
          
          <div className="flex items-center gap-3">
            <button
              onClick={handleCopyTranscript}
              className={`
                inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg
                transition-all duration-200 border
                ${justCopied 
                  ? 'bg-green-50 border-green-200 text-green-700 hover:bg-green-100' 
                  : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300'
                }
                shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1
              `}
            >
              <ClipboardCopyIcon className="w-4 h-4" />
              <span className="min-w-[45px] text-center">
                {justCopied ? "Copied!" : "Copy"}
              </span>
            </button>
            
            <button
              onClick={downloadRecording}
              className="
                inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg
                bg-indigo-500 text-white border border-indigo-500
                hover:bg-indigo-600 hover:border-indigo-600
                transition-all duration-200 shadow-sm hover:shadow-md
                focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1
              "
            >
              <DownloadIcon className="w-4 h-4" />
              <span>Download Audio</span>
            </button>
          </div>
        </div>

        {/* Transcript Content */}
        <div
          ref={transcriptRef}
          className="overflow-auto p-6 flex flex-col gap-y-6 h-full bg-gray-50"
        >
          {[...transcriptItems]
            .sort((a, b) => a.createdAtMs - b.createdAtMs)
            .map((item) => {
              const {
                itemId,
                type,
                role,
                data,
                expanded,
                timestamp,
                title = "",
                isHidden,
                guardrailResult,
              } = item;

              if (isHidden) {
                return null;
              }

              if (type === "MESSAGE") {
                const isUser = role === "user";
                const containerClasses = `flex ${
                  isUser ? "justify-end" : "justify-start"
                }`;
                
                const bubbleClasses = `
                  max-w-2xl px-4 py-3 rounded-2xl shadow-sm
                  ${isUser 
                    ? "bg-indigo-500 text-white" 
                    : "bg-white text-gray-900 border border-gray-200"
                  }
                `;

                const isBracketedMessage = title.startsWith("[") && title.endsWith("]");
                const messageStyle = isBracketedMessage
                  ? `italic ${isUser ? 'text-indigo-200' : 'text-gray-500'}`
                  : '';
                const displayTitle = isBracketedMessage
                  ? title.slice(1, -1)
                  : title;

                return (
                  <div key={itemId} className={containerClasses}>
                    <div className="flex flex-col max-w-2xl">
                      <div className={bubbleClasses}>
                        <div
                          className={`text-xs mb-2 font-medium ${
                            isUser ? "text-indigo-200" : "text-gray-500"
                          }`}
                        >
                          {isUser ? "You" : "Assistant"} • {timestamp}
                        </div>
                        <div className={`whitespace-pre-wrap leading-relaxed ${messageStyle}`}>
                          <ReactMarkdown 
                            className="prose prose-sm max-w-none prose-gray dark:prose-invert"
                            components={{
                              p: ({children}) => <p className="mb-2 last:mb-0">{children}</p>,
                              code: ({children}) => (
                                <code className={`px-1.5 py-0.5 rounded text-xs font-mono ${
                                  isUser ? 'bg-indigo-600' : 'bg-gray-100'
                                }`}>
                                  {children}
                                </code>
                              )
                            }}
                          >
                            {displayTitle}
                          </ReactMarkdown>
                        </div>
                      </div>
                      
                      {guardrailResult && (
                        <div className="mt-2 ml-auto">
                          <div className="bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg">
                            <GuardrailChip guardrailResult={guardrailResult} />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              } 
              
              else if (type === "BREADCRUMB") {
                return (
                  <div
                    key={itemId}
                    className="flex flex-col gap-1 my-2"
                  >
                    <div className="text-xs text-gray-400 font-medium">
                      {timestamp}
                    </div>
                    
                    <div
                      className={`
                        inline-flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-200 
                        rounded-lg text-sm text-blue-800 font-medium w-fit
                        ${data ? "cursor-pointer hover:bg-blue-100 transition-colors duration-200" : ""}
                      `}
                      onClick={() => data && toggleTranscriptItemExpand(itemId)}
                    >
                      {data && (
                        <span
                          className={`text-blue-500 transform transition-transform duration-200 select-none text-xs ${
                            expanded ? "rotate-90" : "rotate-0"
                          }`}
                        >
                          ▶
                        </span>
                      )}
                      <span className="font-mono text-xs">{title}</span>
                    </div>
                    
                    {expanded && data && (
                      <div className="mt-2 ml-4">
                        <div className="bg-gray-900 border border-gray-700 rounded-lg p-4 overflow-x-auto">
                          <pre className="text-green-400 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words">
                            {JSON.stringify(data, null, 2)}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                );
              } 
              
              else {
                return (
                  <div
                    key={itemId}
                    className="flex justify-center py-2"
                  >
                    <div className="bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
                      <span className="text-red-600 text-sm font-medium">
                        Unknown item type: {type}
                      </span>
                      <span className="ml-2 text-xs text-red-400">{timestamp}</span>
                    </div>
                  </div>
                );
              }
            })}
        </div>
      </div>
      <div className="p-4 bg-white border-t border-gray-100 shadow-sm">
        <div className="flex items-center gap-3 max-w-4xl mx-auto">
          <input
            ref={inputRef}
            type="text"
            value={userText}
            onChange={(e) => setUserText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && canSend) {
                onSendMessage();
              }
            }}
            className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 placeholder-gray-500 text-gray-900"
            placeholder="Type a message..."
          />
          
          <button
            onClick={onSendMessage}
            disabled={!canSend || !userText.trim()}
            className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl px-4 py-3 disabled:opacity-50 disabled:hover:bg-indigo-500 transition-colors duration-200 flex-shrink-0 shadow-sm hover:shadow-md"
          >
            <Image 
              src="arrow.svg" 
              alt="Send" 
              width={20} 
              height={20} 
              className="transform rotate-90" 
            />
          </button>
        </div>
      </div>
    </div>
  );
}

export default Transcript;
