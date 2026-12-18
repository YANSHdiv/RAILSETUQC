import React, { useEffect, useRef, useState } from 'react'
import { Bot, Send, X } from 'lucide-react'
import { api } from '../api/client'

interface Props {
  selectedZone: string
  onClose: () => void
}

interface Message {
  sender: 'user' | 'bot'
  text: string
  mode?: string
}

const QUICK_PROMPTS = [
  'Active conflicts?',
  'Highest risk block?',
  'TSR GSR-PSR-05 status?',
  'Night bundling summary',
]

export const SaarthiChatWidget: React.FC<Props> = ({ selectedZone, onClose }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'bot',
      text: 'Namaste! I am RailSetu-Saarthi. Ask about section risk, train protection, TSR T/409 caution, or a CP-SAT scheduling tradeoff.',
    },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim()
    if (!text || sending) return
    setMessages((prev) => [...prev, { sender: 'user', text }])
    setInput('')
    setSending(true)
    try {
      const res = await api.chatSaarthi(text, selectedZone)
      setMessages((prev) => [...prev, { sender: 'bot', text: res.reply, mode: res.mode }])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { sender: 'bot', text: err instanceof Error ? err.message : 'Unable to reach assistant.' },
      ])
    } finally {
      setSending(false)
    }
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    await sendMessage(input)
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-96 max-w-[calc(100vw-2rem)] bg-white rounded-xl border border-slate-300 shadow-2xl overflow-hidden flex flex-col max-h-[520px]">
      <div className="bg-[#001B44] text-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot className="w-4 h-4 text-amber-300" />
          <div>
            <div className="text-xs font-extrabold">RailSetu-Saarthi Chat</div>
            <div className="text-[10px] text-blue-200">Section Controller AI Co-Pilot ({selectedZone})</div>
          </div>
        </div>
        <button onClick={onClose} aria-label="Close assistant" className="text-blue-200 hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-2.5 bg-blue-50 border-b border-blue-200 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => sendMessage(prompt)}
            className="px-2 py-1 rounded-md bg-white hover:bg-blue-100 border border-blue-200 text-[10px] font-semibold text-[#000075] transition disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs bg-slate-50">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-lg px-3 py-2 leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-[#000075] text-white'
                  : 'bg-white border border-slate-200 text-slate-800'
              }`}
            >
              <div>{m.text}</div>
              {m.mode && <div className="text-[9px] text-slate-400 mt-1 font-mono">{m.mode}</div>}
            </div>
          </div>
        ))}
        {sending && <div className="text-[11px] text-slate-400 italic">RailSetu-Saarthi is analyzing corridor state...</div>}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="p-2.5 border-t border-slate-200 bg-white flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask the controller assistant..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#000075]"
        />
        <button
          type="submit"
          disabled={sending}
          aria-label="Send message"
          className="px-3 py-2 rounded-lg bg-[#000075] hover:bg-blue-950 text-white disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  )
}
