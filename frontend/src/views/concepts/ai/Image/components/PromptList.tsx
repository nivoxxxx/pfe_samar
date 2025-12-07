import { useState } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { TbEdit, TbTrash, TbCopy } from 'react-icons/tb'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'

type Prompt = {
    id: string
    title: string
    prompt: string
    createdAt: string
}

type PromptListProps = {
    prompts: Prompt[]
    onEdit: (prompt: Prompt) => void
    onDelete: (id: string) => void
}

const PromptList = ({ prompts, onEdit, onDelete }: PromptListProps) => {
    const handleCopy = (promptText: string) => {
        navigator.clipboard.writeText(promptText)
        toast.push(
            <Notification title={'Prompt copied to clipboard'} type="success" />,
            {
                placement: 'top-center',
            },
        )
    }

    if (prompts.length === 0) {
        return (
            <div className="text-center py-12">
                <p className="text-gray-500 dark:text-gray-400">
                    No prompts saved yet. Create your first prompt above.
                </p>
            </div>
        )
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {prompts.map((prompt) => (
                <Card key={prompt.id} className="p-4">
                    <div className="flex flex-col h-full">
                        <div className="flex-1">
                            <h4 className="font-semibold mb-2 heading-text">
                                {prompt.title}
                            </h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-3">
                                {prompt.prompt}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-500">
                                Created: {new Date(prompt.createdAt).toLocaleDateString()}
                            </p>
                        </div>
                        <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                            <Button
                                size="xs"
                                variant="plain"
                                icon={<TbCopy />}
                                onClick={() => handleCopy(prompt.prompt)}
                            >
                                Copy
                            </Button>
                            <Button
                                size="xs"
                                variant="plain"
                                icon={<TbEdit />}
                                onClick={() => onEdit(prompt)}
                            >
                                Edit
                            </Button>
                            <Button
                                size="xs"
                                variant="plain"
                                color="red-600"
                                icon={<TbTrash />}
                                onClick={() => onDelete(prompt.id)}
                            >
                                Delete
                            </Button>
                        </div>
                    </div>
                </Card>
            ))}
        </div>
    )
}

export default PromptList

