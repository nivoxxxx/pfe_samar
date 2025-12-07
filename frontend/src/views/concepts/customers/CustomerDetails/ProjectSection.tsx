import { useState, useEffect } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import FormItem from '@/components/ui/Form/FormItem'
import Select from '@/components/ui/Select'
import Tag from '@/components/ui/Tag'
import Notification from '@/components/ui/Notification'
import toast from '@/components/ui/toast'
import { TbTrash } from 'react-icons/tb'
import { apiGetVMs, type VM } from '@/services/VmService'
import { 
    apiUpdateCustomerProject, 
    apiAddCustomerProjectNote,
    apiDeleteCustomerProjectNote 
} from '@/services/CustomersService'
import { authApi } from '@/features/auth/api'
import useSWR from 'swr'
import dayjs from 'dayjs'
import type { GetVMsResponse } from '@/services/VmService'
import type { CurrentUserResponse } from '@/features/auth/api'

type ProjectSectionProps = {
    customerId: string
    projectData?: {
        notes?: Array<{
            id: string
            content: string
            createdAt: string
            createdBy: string
            createdById: string
        }>
        attachedVMs?: string[]
    }
    mutate?: () => void
}

const ProjectSection = ({ customerId, projectData, mutate }: ProjectSectionProps) => {
    const [newNote, setNewNote] = useState('')
    const [selectedVMs, setSelectedVMs] = useState<string[]>(projectData?.attachedVMs || [])
    const [isSavingNote, setIsSavingNote] = useState(false)
    const [isSavingVMs, setIsSavingVMs] = useState(false)
    const [isDeletingNote, setIsDeletingNote] = useState<string | null>(null)

    // Fetch current user info
    const { data: currentUserData } = useSWR<CurrentUserResponse>(
        '/v1/users/me',
        authApi.getCurrentUser,
        {
            revalidateOnFocus: false,
        }
    )

    const currentUserEmail = currentUserData?.user?.email || ''

    // Fetch available VMs
    const { data: vmsData, isLoading: vmsLoading } = useSWR<GetVMsResponse>(
        '/v1/vms',
        apiGetVMs,
        {
            revalidateOnFocus: false,
        }
    )

    // Update local state when projectData changes
    useEffect(() => {
        setSelectedVMs(projectData?.attachedVMs || [])
    }, [projectData])

    // Filter out disabled VMs - only show available VMs (running or stopped, not disabled)
    const availableVMs = vmsData?.vms?.filter(vm => {
        const status = vm.status?.toLowerCase()
        return status !== 'disabled'
    }) || []

    // Get all VMs for displaying attached VM details (including disabled ones that might be attached)
    const allVMs = vmsData?.vms || []

    // Convert available VMs to select options
    const vmOptions = availableVMs.map(vm => ({
        value: vm.id,
        label: `${vm.name} (${vm.status})`,
    }))

    // Status color mapping
    const statusColor: Record<string, string> = {
        running: 'bg-emerald-200 dark:bg-emerald-200 text-gray-900 dark:text-gray-900',
        stopped: 'bg-gray-200 dark:bg-gray-200 text-gray-900 dark:text-gray-900',
        disabled: 'bg-red-200 dark:bg-red-200 text-gray-900 dark:text-gray-900',
    }

    // Get notes sorted by date (newest first)
    const notes = Array.isArray(projectData?.notes) 
        ? [...projectData.notes].sort((a, b) => {
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        })
        : []

    const handleAddNote = async () => {
        if (!newNote.trim()) {
            toast.push(
                <Notification type="warning">Please enter a note</Notification>,
                { placement: 'top-center' },
            )
            return
        }

        setIsSavingNote(true)
        try {
            await apiAddCustomerProjectNote(customerId, newNote.trim())
            toast.push(
                <Notification type="success">Note added successfully</Notification>,
                { placement: 'top-center' },
            )
            setNewNote('')
            if (mutate) {
                mutate()
            }
        } catch (error: any) {
            const errorMessage = error?.response?.data?.error?.message || error?.message || 'Failed to add note'
            toast.push(
                <Notification type="danger">{errorMessage}</Notification>,
                { placement: 'top-center' },
            )
        } finally {
            setIsSavingNote(false)
        }
    }

    const handleDeleteNote = async (noteId: string) => {
        setIsDeletingNote(noteId)
        try {
            await apiDeleteCustomerProjectNote(customerId, noteId)
            toast.push(
                <Notification type="success">Note deleted successfully</Notification>,
                { placement: 'top-center' },
            )
            if (mutate) {
                mutate()
            }
        } catch (error: any) {
            const errorMessage = error?.response?.data?.error?.message || error?.message || 'Failed to delete note'
            toast.push(
                <Notification type="danger">{errorMessage}</Notification>,
                { placement: 'top-center' },
            )
        } finally {
            setIsDeletingNote(null)
        }
    }

    const handleSaveVMs = async () => {
        setIsSavingVMs(true)
        try {
            await apiUpdateCustomerProject(customerId, {
                attachedVMs: selectedVMs,
            })
            toast.push(
                <Notification type="success">Virtual machines updated successfully</Notification>,
                { placement: 'top-center' },
            )
            if (mutate) {
                mutate()
            }
        } catch (error: any) {
            const errorMessage = error?.response?.data?.error?.message || error?.message || 'Failed to save virtual machines'
            toast.push(
                <Notification type="danger">{errorMessage}</Notification>,
                { placement: 'top-center' },
            )
        } finally {
            setIsSavingVMs(false)
        }
    }

    return (
        <div className="flex flex-col gap-6">
            {/* Add Note Section */}
            <div>
                <h6 className="mb-4">Add Project Note</h6>
                <FormItem>
                    <Input
                        textArea
                        rows={4}
                        placeholder="Add a note about this customer's project..."
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                                handleAddNote()
                            }
                        }}
                    />
                </FormItem>
                <div className="flex justify-end mt-2">
                    <Button
                        variant="solid"
                        onClick={handleAddNote}
                        loading={isSavingNote}
                        disabled={!newNote.trim()}
                    >
                        Add Note
                    </Button>
                </div>
            </div>

            {/* Notes List */}
            {notes.length > 0 && (
                <div>
                    <h6 className="mb-4">Project Notes ({notes.length})</h6>
                    <div className="flex flex-col gap-3">
                        {notes.map((note) => {
                            const canDelete = note.createdById === currentUserEmail
                            const noteDate = dayjs(note.createdAt)
                            
                            return (
                                <Card key={note.id} className="p-4">
                                    <div className="flex flex-col gap-2">
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <p className="text-gray-900 dark:text-gray-100 whitespace-pre-wrap">
                                                    {note.content}
                                                </p>
                                            </div>
                                            {canDelete && (
                                                <Button
                                                    size="sm"
                                                    variant="plain"
                                                    icon={<TbTrash />}
                                                    onClick={() => handleDeleteNote(note.id)}
                                                    loading={isDeletingNote === note.id}
                                                    className="text-red-600 hover:text-red-700"
                                                />
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                                            <span className="font-semibold">{note.createdBy}</span>
                                            <span>•</span>
                                            <span>{noteDate.format('MMM DD, YYYY')}</span>
                                            <span>•</span>
                                            <span>{noteDate.format('hh:mm A')}</span>
                                        </div>
                                    </div>
                                </Card>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* Attached VMs Section */}
            <div>
                <h6 className="mb-4">Attached Virtual Machines</h6>
                <FormItem>
                    <Select
                        isMulti
                        options={vmOptions}
                        value={vmOptions.filter(option => selectedVMs.includes(option.value))}
                        onChange={(selected) => {
                            const values = selected ? (Array.isArray(selected) ? selected.map(s => s.value) : [selected.value]) : []
                            setSelectedVMs(values)
                        }}
                        placeholder="Select VMs to attach..."
                        isLoading={vmsLoading}
                        isDisabled={vmsLoading}
                    />
                </FormItem>
                {selectedVMs.length > 0 && (
                    <div className="mt-3">
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                            {selectedVMs.length} VM{selectedVMs.length > 1 ? 's' : ''} attached
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {selectedVMs.map(vmId => {
                                const vm = allVMs.find(v => v.id === vmId)
                                if (!vm) return null
                                
                                return (
                                    <Card key={vmId} className="p-4">
                                        <div className="flex flex-col gap-3">
                                            <div className="flex items-center justify-between">
                                                <h6 className="font-semibold text-lg">{vm.name}</h6>
                                                <Tag className={statusColor[vm.status] || statusColor.stopped}>
                                                    <span className="capitalize">{vm.status}</span>
                                                </Tag>
                                            </div>
                                            
                                            <div className="grid grid-cols-2 gap-3 text-sm">
                                                <div>
                                                    <span className="text-gray-600 dark:text-gray-400">IP Address:</span>
                                                    <p className="font-semibold">{vm.ipAddress || 'N/A'}</p>
                                                </div>
                                                <div>
                                                    <span className="text-gray-600 dark:text-gray-400">OS:</span>
                                                    <p className="font-semibold">{vm.os || 'N/A'}</p>
                                                </div>
                                                <div>
                                                    <span className="text-gray-600 dark:text-gray-400">CPU:</span>
                                                    <p className="font-semibold">{vm.cpu || 0} cores</p>
                                                </div>
                                                <div>
                                                    <span className="text-gray-600 dark:text-gray-400">RAM:</span>
                                                    <p className="font-semibold">{vm.ram || 0} GB</p>
                                                </div>
                                                <div className="col-span-2">
                                                    <span className="text-gray-600 dark:text-gray-400">Storage:</span>
                                                    <p className="font-semibold">{vm.storage || 0} GB</p>
                                                </div>
                                            </div>
                                        </div>
                                    </Card>
                                )
                            })}
                        </div>
                    </div>
                )}
                <div className="flex justify-end mt-4">
                    <Button
                        variant="solid"
                        onClick={handleSaveVMs}
                        loading={isSavingVMs}
                        disabled={vmsLoading}
                    >
                        Save VMs
                    </Button>
                </div>
            </div>
        </div>
    )
}

export default ProjectSection
