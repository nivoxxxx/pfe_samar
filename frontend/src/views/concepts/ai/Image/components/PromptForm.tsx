import { useState, useEffect } from 'react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'
import { TbCheck } from 'react-icons/tb'

type PromptFormProps = {
    onSave: (prompt: string) => void
    currentPrompt?: string
}

const PromptForm = ({ onSave, currentPrompt = '' }: PromptFormProps) => {
    const [prompt, setPrompt] = useState(currentPrompt)

    useEffect(() => {
        setPrompt(currentPrompt)
    }, [currentPrompt])

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (!prompt.trim()) {
            toast.push(
                <Notification title={'Please enter a prompt'} type="danger" />,
                {
                    placement: 'top-center',
                },
            )
            return
        }

        onSave(prompt.trim())
    }

    return (
        <div className="rounded-lg p-4 border-2 border-gray-100 dark:border-gray-700">
            <form onSubmit={handleSubmit}>
                <div className="mb-4">
                    <label className="block text-sm font-semibold mb-2 heading-text">
                        Admin Prompt
                    </label>
                    <Input
                        textArea
                        rows={6}
                        placeholder="Enter your prompt here..."
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                    />
                </div>
                <div className="flex gap-2 justify-end">
                    <Button
                        size="sm"
                        variant="solid"
                        icon={<TbCheck />}
                        type="submit"
                    >
                        Save Prompt
                    </Button>
                </div>
            </form>
        </div>
    )
}

export default PromptForm

