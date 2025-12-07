import { useEffect } from 'react'
import ChatView from './components/ChatView'
import ChatHistoryRenameDialog from './components/ChatHistoryRenameDialog'
import { usGenerativeChatStore } from './store/generativeChatStore'
import { apiGetChatHistory } from '@/services/AiService'
import useSWR from 'swr'
import type { GetChatHistoryResponse } from './types'

const GenerativeChat = () => {
    const { 
        setChatHistory, 
        setSelectedConversation, 
        setSessionId,
        selectedConversation 
    } = usGenerativeChatStore()

    const { data: chatHistoryData } = useSWR(
        ['/api/ai/chat/history'],
        () => apiGetChatHistory<GetChatHistoryResponse>(),
        {
            revalidateOnFocus: false,
            revalidateIfStale: false,
            revalidateOnReconnect: false,
        },
    )

    useEffect(() => {
        if (chatHistoryData && chatHistoryData.length > 0) {
            setChatHistory(chatHistoryData)
            
            // Get sessionId from the first chat history item
            const sessionId = chatHistoryData[0]?.id
            if (sessionId) {
                setSessionId(sessionId)
            }

            // If there's conversation history and no conversation is selected, auto-select it
            const hasConversation = chatHistoryData[0]?.conversation && 
                                   chatHistoryData[0].conversation.length > 0
            
            if (hasConversation && !selectedConversation) {
                setSelectedConversation(sessionId)
            }
        }
    }, [chatHistoryData, setChatHistory, setSessionId, setSelectedConversation, selectedConversation])

    return (
        <div className="h-full">
            <div className="flex flex-auto gap-4 h-full">
                <ChatView />
                <ChatHistoryRenameDialog />
            </div>
        </div>
    )
}

export default GenerativeChat
