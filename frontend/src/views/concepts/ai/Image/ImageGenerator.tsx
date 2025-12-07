import { useState, useEffect } from 'react'
import GeneratorHeader from './components/GeneratorHeader'
import PromptForm from './components/PromptForm'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { TbCopy, TbTrash } from 'react-icons/tb'
import toast from '@/components/ui/toast'
import Notification from '@/components/ui/Notification'
import ConfirmDialog from '@/components/shared/ConfirmDialog'
import {
    apiGetAdminPrompt,
    apiSaveAdminPrompt,
    apiDeleteAdminPrompt,
} from '@/services/AiService'

type AdminPromptResponse = {
    success: boolean
    prompt: string
    updatedAt?: string
}

const ImageGenerator = () => {
    const [savedPrompt, setSavedPrompt] = useState<string>('')
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [loading, setLoading] = useState(true)

    // Load prompt from database on mount
    useEffect(() => {
        const loadPrompt = async () => {
            try {
                setLoading(true)
                const response = await apiGetAdminPrompt<AdminPromptResponse>()
                if (response?.success && response.prompt) {
                    setSavedPrompt(response.prompt)
                }
            } catch (error) {
                console.error('Failed to load prompt:', error)
                toast.push(
                    <Notification
                        title={'Failed to load prompt'}
                        type="danger"
                    />,
                    {
                        placement: 'top-center',
                    },
                )
            } finally {
                setLoading(false)
            }
        }
        loadPrompt()
    }, [])

    const handleSave = async (prompt: string) => {
        try {
            const response = await apiSaveAdminPrompt<AdminPromptResponse>({
                prompt,
            })
            if (response?.success) {
                setSavedPrompt(prompt)
                toast.push(
                    <Notification
                        title={'Prompt saved successfully'}
                        type="success"
                    />,
                    {
                        placement: 'top-center',
                    },
                )
            }
        } catch (error) {
            console.error('Failed to save prompt:', error)
            toast.push(
                <Notification title={'Failed to save prompt'} type="danger" />,
                {
                    placement: 'top-center',
                },
            )
        }
    }

    const handleDelete = () => {
        setDeleteDialogOpen(true)
    }

    const handleConfirmDelete = async () => {
        try {
            const response = await apiDeleteAdminPrompt<{ success: boolean }>()
            if (response?.success) {
                setSavedPrompt('')
                setDeleteDialogOpen(false)
                toast.push(
                    <Notification title={'Prompt deleted'} type="success" />,
                    {
                        placement: 'top-center',
                    },
                )
            }
        } catch (error) {
            console.error('Failed to delete prompt:', error)
            toast.push(
                <Notification title={'Failed to delete prompt'} type="danger" />,
                {
                    placement: 'top-center',
                },
            )
            setDeleteDialogOpen(false)
        }
    }

    const handleCancelDelete = () => {
        setDeleteDialogOpen(false)
    }

    const handleCopy = () => {
        navigator.clipboard.writeText(savedPrompt)
        toast.push(
            <Notification title={'Prompt copied to clipboard'} type="success" />,
            {
                placement: 'top-center',
            },
        )
    }

    return (
        <>
            <GeneratorHeader />
            <div className="mt-6">
                <PromptForm
                    onSave={handleSave}
                    currentPrompt={savedPrompt}
                />
            </div>
            {savedPrompt && (
                <div className="mt-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="heading-text">Saved Prompt</h3>
                        <div className="flex gap-2">
                            <Button
                                size="sm"
                                variant="plain"
                                icon={<TbCopy />}
                                onClick={handleCopy}
                            >
                                Copy
                            </Button>
                            <Button
                                size="sm"
                                variant="plain"
                                color="red-600"
                                icon={<TbTrash />}
                                onClick={handleDelete}
                            >
                                Delete
                            </Button>
                        </div>
                    </div>
                    <Card className="p-4">
                        <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                            {savedPrompt}
                        </p>
                    </Card>
                </div>
            )}
            <ConfirmDialog
                isOpen={deleteDialogOpen}
                type="danger"
                title="Delete Prompt"
                onClose={handleCancelDelete}
                onRequestClose={handleCancelDelete}
                onCancel={handleCancelDelete}
                onConfirm={handleConfirmDelete}
            >
                <p>
                    Are you sure you want to delete this prompt? This action
                    cannot be undone.
                </p>
            </ConfirmDialog>
        </>
    )
}

export default ImageGenerator
