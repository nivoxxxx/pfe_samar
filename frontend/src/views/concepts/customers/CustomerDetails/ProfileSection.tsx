import { useState } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Avatar from '@/components/ui/Avatar/Avatar'
import Notification from '@/components/ui/Notification'
import Tooltip from '@/components/ui/Tooltip'
import Dropdown from '@/components/ui/Dropdown'
import Tag from '@/components/ui/Tag'
import toast from '@/components/ui/toast'
import ConfirmDialog from '@/components/shared/ConfirmDialog'
import { HiPencil, HiOutlineTrash } from 'react-icons/hi'
import { TbChevronDown } from 'react-icons/tb'
import { useNavigate } from 'react-router'
import { apiUpdateCustomerLeadStatus } from '@/services/CustomersService'

type CustomerInfoFieldProps = {
    title?: string
    value?: string
}

type ProfileSectionProps = {
    data: Partial<{
        id: string
        img: string
        name: string
        email: string
        leadStatus: string
        personalInfo: {
            location: string
            title: string
            phoneNumber: string
        }
    }>
    mutate?: () => void
}

const leadStatusColor: Record<string, string> = {
    'Open Lead': 'bg-blue-200 dark:bg-blue-200 text-gray-900 dark:text-gray-900',
    'Lead Qualified': 'bg-purple-200 dark:bg-purple-200 text-gray-900 dark:text-gray-900',
    'Customer': 'bg-emerald-200 dark:bg-emerald-200 text-gray-900 dark:text-gray-900',
    'Lost': 'bg-red-200 dark:bg-red-200 text-gray-900 dark:text-gray-900',
    'Closed': 'bg-gray-200 dark:bg-gray-200 text-gray-900 dark:text-gray-900',
}

const leadStatusOptions = [
    'Open Lead',
    'Lead Qualified',
    'Customer',
    'Lost',
    'Closed',
]

const CustomerInfoField = ({ title, value }: CustomerInfoFieldProps) => {
    return (
        <div>
            <span className="font-semibold">{title}</span>
            <p className="heading-text font-bold">{value}</p>
        </div>
    )
}

const ProfileSection = ({ data = {}, mutate }: ProfileSectionProps) => {
    const navigate = useNavigate()

    const [dialogOpen, setDialogOpen] = useState(false)

    const handleDialogClose = () => {
        setDialogOpen(false)
    }

    const handleDialogOpen = () => {
        setDialogOpen(true)
    }

    const handleDelete = () => {
        setDialogOpen(false)
        navigate('/concepts/customers/customer-list')
        toast.push(
            <Notification title={'Successfully Deleted'} type="success">
                Customer successfuly deleted
            </Notification>,
        )
    }

    const handleEdit = () => {
        navigate(`/concepts/customers/customer-edit/${data.id}`)
    }

    const handleLeadStatusChange = async (newStatus: string) => {
        if (!data.id) return
        
        try {
            await apiUpdateCustomerLeadStatus(data.id, newStatus)
            toast.push(
                <Notification type="success">Lead status updated successfully</Notification>,
                { placement: 'top-center' },
            )
            // Refresh the customer data
            if (mutate) {
                mutate()
            }
        } catch (error: any) {
            const errorMessage = error?.response?.data?.error?.message || error?.message || 'Failed to update lead status'
            toast.push(
                <Notification type="danger">{errorMessage}</Notification>,
                { placement: 'top-center' },
            )
        }
    }

    return (
        <Card className="w-full">
            <div className="flex justify-end">
                <Tooltip title="Edit customer">
                    <button
                        className="close-button button-press-feedback"
                        type="button"
                        onClick={handleEdit}
                    >
                        <HiPencil />
                    </button>
                </Tooltip>
            </div>
            <div className="flex flex-col xl:justify-between h-full 2xl:min-w-[360px] mx-auto">
                <div className="flex xl:flex-col items-center gap-4 mt-6">
                    <Avatar size={90} shape="circle" src={data.img} />
                    <h4 className="font-bold">{data.name}</h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-y-7 gap-x-4 mt-10">
                    <CustomerInfoField title="Email" value={data.email} />
                    <CustomerInfoField
                        title="Phone"
                        value={data.personalInfo?.phoneNumber}
                    />
                    <div>
                        <span className="font-semibold">Lead Status</span>
                        <div className="mt-2">
                            <Dropdown
                                renderTitle={
                                    <div
                                        className="inline-flex items-center gap-2 py-1 px-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                                        role="button"
                                    >
                                        <Tag className={leadStatusColor[data.leadStatus || 'Open Lead'] || leadStatusColor['Open Lead']}>
                                            <span>{data.leadStatus || 'Open Lead'}</span>
                                        </Tag>
                                        <TbChevronDown className="text-sm" />
                                    </div>
                                }
                            >
                                {leadStatusOptions
                                    .filter((status) => status !== (data.leadStatus || 'Open Lead'))
                                    .map((status) => (
                                        <Dropdown.Item
                                            key={status}
                                            eventKey={status}
                                            onClick={() =>
                                                handleLeadStatusChange(status)
                                            }
                                        >
                                            {status}
                                        </Dropdown.Item>
                                    ))}
                            </Dropdown>
                        </div>
                    </div>
                </div>
                <div className="flex flex-col gap-4">
                    <Button
                        block
                        customColorClass={() =>
                            'text-error hover:border-error hover:ring-1 ring-error hover:text-error'
                        }
                        icon={<HiOutlineTrash />}
                        onClick={handleDialogOpen}
                    >
                        Delete
                    </Button>
                </div>
                <ConfirmDialog
                    isOpen={dialogOpen}
                    type="danger"
                    title="Delete customer"
                    onClose={handleDialogClose}
                    onRequestClose={handleDialogClose}
                    onCancel={handleDialogClose}
                    onConfirm={handleDelete}
                >
                    <p>
                        Are you sure you want to delete this customer? All
                        record related to this customer will be deleted as well.
                        This action cannot be undone.
                    </p>
                </ConfirmDialog>
            </div>
        </Card>
    )
}

export default ProfileSection
