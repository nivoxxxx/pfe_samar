import { useState, useEffect, useMemo } from 'react'
import Container from '@/components/shared/Container'
import AdaptiveCard from '@/components/shared/AdaptiveCard'
import Button from '@/components/ui/Button'
import DataTable from '@/components/shared/DataTable'
import Tag from '@/components/ui/Tag'
import Dialog from '@/components/ui/Dialog'
import Input from '@/components/ui/Input'
import Tooltip from '@/components/ui/Tooltip'
import DebouceInput from '@/components/shared/DebouceInput'
import { FormContainer, FormItem } from '@/components/ui/Form'
import Select from '@/components/ui/Select'
import Notification from '@/components/ui/Notification'
import type { ColumnDef, OnSortParam } from '@/components/shared/DataTable'
import toast from '@/components/ui/toast'
import { HiOutlinePlus } from 'react-icons/hi'
import { TbRefresh, TbSearch, TbEye, TbPlayerPlay, TbPlayerStop, TbBan, TbServer } from 'react-icons/tb'
import dayjs from 'dayjs'
import cloneDeep from 'lodash/cloneDeep'
import { 
    apiGetVMs, 
    apiCreateVM, 
    apiStartVM, 
    apiStopVM, 
    apiDisableVM,
    type GetVMsResponse,
    type CreateVMResponse,
    type VMActionResponse 
} from '@/services/VmService'

// Virtual Machine type definition
export interface VirtualMachine {
    id: string
    name: string
    status: 'running' | 'stopped' | 'disabled'
    ipAddress: string
    cpu: number
    ram: number // in GB
    storage: number // in GB
    os: string
    createdAt: string
    lastStarted?: string
    lastStopped?: string
}


const statusColor: Record<string, string> = {
    running: 'bg-emerald-200 dark:bg-emerald-200 text-gray-900 dark:text-gray-900',
    stopped: 'bg-yellow-200 dark:bg-yellow-200 text-gray-900 dark:text-gray-900',
    disabled: 'bg-red-200 dark:bg-red-200 text-gray-900 dark:text-gray-900',
}

const OS_OPTIONS = [
    { value: 'ubuntu-22.04', label: 'Ubuntu 22.04' },
    { value: 'ubuntu-20.04', label: 'Ubuntu 20.04' },
    { value: 'centos-8', label: 'CentOS 8' },
    { value: 'debian-11', label: 'Debian 11' },
    { value: 'windows-server-2022', label: 'Windows Server 2022' },
]

const VirtualMachines = () => {
    const [vms, setVms] = useState<VirtualMachine[]>([])
    const [allVms, setAllVms] = useState<VirtualMachine[]>([])
    const [loading, setLoading] = useState(false)
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
    const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
    const [selectedVm, setSelectedVm] = useState<VirtualMachine | null>(null)
    const [isConfirmStartDialogOpen, setIsConfirmStartDialogOpen] = useState(false)
    const [isConfirmStopDialogOpen, setIsConfirmStopDialogOpen] = useState(false)
    const [isConfirmDisableDialogOpen, setIsConfirmDisableDialogOpen] = useState(false)
    const [vmToAction, setVmToAction] = useState<VirtualMachine | null>(null)
    const [formData, setFormData] = useState({
        name: '',
        ipAddress: '',
        cpu: 2,
        ram: 4,
        storage: 50,
        os: '',
    })
    const [formErrors, setFormErrors] = useState<Record<string, string>>({})
    const [submitting, setSubmitting] = useState(false)
    const [tableData, setTableData] = useState({
        total: 0,
        pageIndex: 1,
        pageSize: 10,
        query: '',
        sort: {
            order: '' as '' | 'asc' | 'desc',
            key: '',
        },
    })

    const fetchVMs = async () => {
        setLoading(true)
        try {
            const response = await apiGetVMs<GetVMsResponse>()
            if (response.success && response.vms) {
                setAllVms(response.vms)
                setTableData((prev) => ({
                    ...prev,
                    total: response.vms.length,
                }))
            }
        } catch (error: any) {
            const message = error.response?.data?.error?.message || error.message || 'Failed to fetch virtual machines'
            toast.push(
                <Notification type="danger" title="Error" closable>
                    {message}
                </Notification>,
                {
                    placement: 'top-center',
                }
            )
        } finally {
            setLoading(false)
        }
    }

    // Filter and paginate VMs client-side
    useEffect(() => {
        let filtered = allVms

        // Apply search filter
        if (tableData.query) {
            const query = tableData.query.toLowerCase()
            filtered = allVms.filter(
                (vm) =>
                    vm.name.toLowerCase().includes(query) ||
                    vm.ipAddress.toLowerCase().includes(query) ||
                    vm.os.toLowerCase().includes(query)
            )
        }

        // Apply pagination
        const startIndex = (tableData.pageIndex - 1) * tableData.pageSize
        const endIndex = startIndex + tableData.pageSize
        const paginated = filtered.slice(startIndex, endIndex)

        setVms(paginated)
        setTableData((prev) => ({
            ...prev,
            total: filtered.length,
        }))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [allVms, tableData.query, tableData.pageIndex, tableData.pageSize])

    useEffect(() => {
        fetchVMs()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const handleSearch = (value: string) => {
        const newTableData = cloneDeep(tableData)
        newTableData.query = value
        newTableData.pageIndex = 1
        setTableData(newTableData)
    }

    const handleRefresh = async () => {
        await fetchVMs()
        toast.push(
            <Notification type="success" title="Success" closable>
                Virtual machines list refreshed successfully
            </Notification>,
            {
                placement: 'top-center',
            }
        )
    }

    const handleViewVm = (vm: VirtualMachine) => {
        setSelectedVm(vm)
        setIsViewDialogOpen(true)
    }

    const handleStartClick = (vm: VirtualMachine) => {
        setVmToAction(vm)
        setIsConfirmStartDialogOpen(true)
    }

    const handleStart = async () => {
        if (!vmToAction) return
        
        setIsConfirmStartDialogOpen(false)
        setLoading(true)
        try {
            const response = await apiStartVM<VMActionResponse>(vmToAction.id)
            if (response.success && response.vm) {
                setAllVms(prev => prev.map(v => 
                    v.id === response.vm.id 
                        ? response.vm
                        : v
                ))
                toast.push(
                    <Notification type="success" title="Success" closable>
                        {response.message || `Virtual machine "${vmToAction.name}" started successfully`}
                    </Notification>,
                    {
                        placement: 'top-center',
                    }
                )
            }
        } catch (error: any) {
            const message = error.response?.data?.error?.message || error.message || 'Failed to start virtual machine'
            toast.push(
                <Notification type="danger" title="Error" closable>
                    {message}
                </Notification>,
                {
                    placement: 'top-center',
                }
            )
        } finally {
            setLoading(false)
            setVmToAction(null)
        }
    }

    const handleStopClick = (vm: VirtualMachine) => {
        setVmToAction(vm)
        setIsConfirmStopDialogOpen(true)
    }

    const handleStop = async () => {
        if (!vmToAction) return
        
        setIsConfirmStopDialogOpen(false)
        setLoading(true)
        try {
            const response = await apiStopVM<VMActionResponse>(vmToAction.id)
            if (response.success && response.vm) {
                setAllVms(prev => prev.map(v => 
                    v.id === response.vm.id 
                        ? response.vm
                        : v
                ))
                toast.push(
                    <Notification type="success" title="Success" closable>
                        {response.message || `Virtual machine "${vmToAction.name}" stopped successfully`}
                    </Notification>,
                    {
                        placement: 'top-center',
                    }
                )
            }
        } catch (error: any) {
            const message = error.response?.data?.error?.message || error.message || 'Failed to stop virtual machine'
            toast.push(
                <Notification type="danger" title="Error" closable>
                    {message}
                </Notification>,
                {
                    placement: 'top-center',
                }
            )
        } finally {
            setLoading(false)
            setVmToAction(null)
        }
    }

    const handleDisableClick = (vm: VirtualMachine) => {
        setVmToAction(vm)
        setIsConfirmDisableDialogOpen(true)
    }

    const handleDisable = async () => {
        if (!vmToAction) return
        
        setIsConfirmDisableDialogOpen(false)
        setLoading(true)
        try {
            const response = await apiDisableVM<VMActionResponse>(vmToAction.id)
            if (response.success && response.vm) {
                setAllVms(prev => prev.map(v => 
                    v.id === response.vm.id 
                        ? response.vm
                        : v
                ))
                toast.push(
                    <Notification type="success" title="Success" closable>
                        {response.message || `Virtual machine "${vmToAction.name}" disabled successfully`}
                    </Notification>,
                    {
                        placement: 'top-center',
                    }
                )
            }
        } catch (error: any) {
            const message = error.response?.data?.error?.message || error.message || 'Failed to disable virtual machine'
            toast.push(
                <Notification type="danger" title="Error" closable>
                    {message}
                </Notification>,
                {
                    placement: 'top-center',
                }
            )
        } finally {
            setLoading(false)
            setVmToAction(null)
        }
    }

    const handlePaginationChange = (pageIndex: number) => {
        setTableData((prev) => ({ ...prev, pageIndex }))
    }

    const handleSelectChange = (pageSize: number) => {
        setTableData((prev) => ({ ...prev, pageSize, pageIndex: 1 }))
    }

    const handleSort = ({ order, key }: OnSortParam) => {
        setTableData((prev) => ({
            ...prev,
            sort: { order, key: key as string },
        }))
    }

    const validateIPAddress = (ip: string): boolean => {
        const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
        return ipRegex.test(ip.trim())
    }

    const validateForm = () => {
        const errors: Record<string, string> = {}
        
        if (!formData.name.trim()) {
            errors.name = 'Name is required'
        }

        if (!formData.os) {
            errors.os = 'Operating system is required'
        }

        if (!formData.ipAddress || !formData.ipAddress.trim()) {
            errors.ipAddress = 'IP address is required'
        } else if (!validateIPAddress(formData.ipAddress)) {
            errors.ipAddress = 'Invalid IP address format (e.g., 192.168.1.1)'
        }

        if (formData.cpu < 1) {
            errors.cpu = 'CPU must be at least 1'
        }

        if (formData.ram < 1) {
            errors.ram = 'RAM must be at least 1 GB'
        }

        if (formData.storage < 10) {
            errors.storage = 'Storage must be at least 10 GB'
        }

        setFormErrors(errors)
        return Object.keys(errors).length === 0
    }

    const handleSubmit = async () => {
        if (!validateForm()) {
            toast.push(
                <Notification type="warning" title="Validation Error" closable>
                    Please fix the form errors before submitting
                </Notification>,
                {
                    placement: 'top-center',
                }
            )
            return
        }

        setSubmitting(true)
        try {
            const osLabel = OS_OPTIONS.find(o => o.value === formData.os)?.label || formData.os
            const response = await apiCreateVM<CreateVMResponse>({
                name: formData.name.trim(),
                os: osLabel,
                ipAddress: formData.ipAddress.trim(),
                cpu: formData.cpu,
                ram: formData.ram,
                storage: formData.storage,
            })

            if (response.success && response.vm) {
                setAllVms(prev => [response.vm, ...prev])
                setTableData((prev) => ({
                    ...prev,
                    total: prev.total + 1,
                }))
                toast.push(
                    <Notification type="success" title="Success" closable>
                        Virtual machine created successfully
                    </Notification>,
                    {
                        placement: 'top-center',
                    }
                )
                setIsAddDialogOpen(false)
                setFormData({ name: '', ipAddress: '', cpu: 2, ram: 4, storage: 50, os: '' })
                setFormErrors({})
            }
        } catch (error: any) {
            const message = error.response?.data?.error?.message || error.message || 'Failed to create virtual machine'
            toast.push(
                <Notification type="danger" title="Error" closable>
                    {message}
                </Notification>,
                {
                    placement: 'top-center',
                }
            )
        } finally {
            setSubmitting(false)
        }
    }

    const handleDialogOpen = () => {
        setIsAddDialogOpen(true)
        setFormData({ name: '', ipAddress: '', cpu: 2, ram: 4, storage: 50, os: '' })
        setFormErrors({})
    }

    const handleDialogClose = () => {
        setIsAddDialogOpen(false)
        setFormData({ name: '', ipAddress: '', cpu: 2, ram: 4, storage: 50, os: '' })
        setFormErrors({})
    }

    const columns: ColumnDef<VirtualMachine>[] = useMemo(
        () => [
            {
                header: 'Name',
                accessorKey: 'name',
                cell: (props) => {
                    const row = props.row.original
                    return (
                        <div className="flex items-center">
                            <TbServer className="text-xl mr-2 text-gray-500" />
                            <div>
                                <div className="font-semibold text-gray-900 dark:text-gray-100">
                                    {row.name}
                                </div>
                                <div className="text-sm text-gray-500">{row.os}</div>
                            </div>
                        </div>
                    )
                },
            },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: (props) => {
                    const status = props.row.original.status
                    return (
                        <Tag className={statusColor[status] || statusColor.stopped}>
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                        </Tag>
                    )
                },
            },
            {
                header: 'IP Address',
                accessorKey: 'ipAddress',
                cell: (props) => {
                    return <span>{props.row.original.ipAddress || 'N/A'}</span>
                },
            },
            {
                header: 'CPU',
                accessorKey: 'cpu',
                cell: (props) => {
                    const cpu = props.row.original.cpu ?? 0
                    return <span>{cpu} cores</span>
                },
            },
            {
                header: 'RAM',
                accessorKey: 'ram',
                cell: (props) => {
                    const ram = props.row.original.ram ?? 0
                    return <span>{ram} GB</span>
                },
            },
            {
                header: 'Storage',
                accessorKey: 'storage',
                cell: (props) => {
                    const storage = props.row.original.storage ?? 0
                    return <span>{storage} GB</span>
                },
            },
            {
                header: 'Created At',
                accessorKey: 'createdAt',
                cell: (props) => {
                    const date = props.row.original.createdAt
                    return date ? dayjs(date).format('MMM DD, YYYY') : 'N/A'
                },
            },
            {
                header: '',
                id: 'action',
                cell: (props) => {
                    const vm = props.row.original
                    return (
                        <div className="flex items-center justify-end gap-2">
                            <Tooltip title="View Details">
                                <div
                                    className="text-xl cursor-pointer select-none font-semibold hover:text-primary"
                                    role="button"
                                    onClick={() => handleViewVm(vm)}
                                >
                                    <TbEye />
                                </div>
                            </Tooltip>
                            {vm.status !== 'disabled' && (
                                <>
                                    {vm.status === 'stopped' ? (
                                        <Tooltip title="Start">
                                            <div
                                                className="text-xl cursor-pointer select-none font-semibold hover:text-emerald-600"
                                                role="button"
                                                onClick={() => handleStartClick(vm)}
                                            >
                                                <TbPlayerPlay />
                                            </div>
                                        </Tooltip>
                                    ) : (
                                        <Tooltip title="Stop">
                                            <div
                                                className="text-xl cursor-pointer select-none font-semibold hover:text-yellow-600"
                                                role="button"
                                                onClick={() => handleStopClick(vm)}
                                            >
                                                <TbPlayerStop />
                                            </div>
                                        </Tooltip>
                                    )}
                                    <Tooltip title="Disable">
                                        <div
                                            className="text-xl cursor-pointer select-none font-semibold hover:text-red-600"
                                            role="button"
                                            onClick={() => handleDisableClick(vm)}
                                        >
                                            <TbBan />
                                        </div>
                                    </Tooltip>
                                </>
                            )}
                        </div>
                    )
                },
            },
        ],
        []
    )

    return (
        <>
            <Container>
                <AdaptiveCard>
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                            <div>
                                <h3>Virtual Machines</h3>
                                <p className="text-gray-500 text-sm mt-1">
                                    Manage your virtual machines ({tableData.total} total)
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    variant="plain"
                                    size="sm"
                                    icon={<TbRefresh />}
                                    onClick={handleRefresh}
                                    loading={loading}
                                >
                                    Refresh
                                </Button>
                                <Button
                                    variant="solid"
                                    size="sm"
                                    icon={<HiOutlinePlus />}
                                    onClick={handleDialogOpen}
                                >
                                    Add VM
                                </Button>
                            </div>
                        </div>

                        <div className="flex flex-col md:flex-row md:items-center gap-2 mb-4">
                            <DebouceInput
                                className="max-w-md"
                                placeholder="Search by name, IP address, or OS..."
                                prefix={<TbSearch className="text-lg" />}
                                onDebounceChange={handleSearch}
                            />
                        </div>

                        <DataTable
                            columns={columns}
                            data={vms}
                            loading={loading}
                            pagingData={{
                                total: tableData.total,
                                pageIndex: tableData.pageIndex,
                                pageSize: tableData.pageSize,
                            }}
                            onPaginationChange={handlePaginationChange}
                            onSelectChange={handleSelectChange}
                            onSort={handleSort}
                        />
                    </div>
                </AdaptiveCard>
            </Container>

            <Dialog
                isOpen={isAddDialogOpen}
                onClose={handleDialogClose}
                width={500}
            >
                <div className="p-6">
                    <h4 className="mb-6">Add New Virtual Machine</h4>
                    <FormContainer>
                        <FormItem
                            label="Name"
                            invalid={!!formErrors.name}
                            errorMessage={formErrors.name}
                        >
                            <Input
                                placeholder="Enter VM name"
                                value={formData.name}
                                onChange={(e) =>
                                    setFormData({ ...formData, name: e.target.value })
                                }
                            />
                        </FormItem>
                        <FormItem
                            label="Operating System"
                            invalid={!!formErrors.os}
                            errorMessage={formErrors.os}
                        >
                            <Select
                                placeholder="Select OS..."
                                options={OS_OPTIONS}
                                value={OS_OPTIONS.find(o => o.value === formData.os) || null}
                                onChange={(selected) =>
                                    setFormData({ 
                                        ...formData, 
                                        os: (selected as { value: string; label: string })?.value || '' 
                                    })
                                }
                            />
                        </FormItem>
                        <FormItem
                            label="IP Address"
                            invalid={!!formErrors.ipAddress}
                            errorMessage={formErrors.ipAddress}
                        >
                            <Input
                                placeholder="e.g., 192.168.1.100"
                                value={formData.ipAddress}
                                onChange={(e) =>
                                    setFormData({ ...formData, ipAddress: e.target.value })
                                }
                            />
                        </FormItem>
                        <FormItem
                            label="CPU Cores"
                            invalid={!!formErrors.cpu}
                            errorMessage={formErrors.cpu}
                        >
                            <Input
                                type="number"
                                min="1"
                                placeholder="Number of CPU cores"
                                value={formData.cpu.toString()}
                                onChange={(e) =>
                                    setFormData({ ...formData, cpu: parseInt(e.target.value) || 1 })
                                }
                            />
                        </FormItem>
                        <FormItem
                            label="RAM (GB)"
                            invalid={!!formErrors.ram}
                            errorMessage={formErrors.ram}
                        >
                            <Input
                                type="number"
                                min="1"
                                placeholder="RAM in GB"
                                value={formData.ram.toString()}
                                onChange={(e) =>
                                    setFormData({ ...formData, ram: parseInt(e.target.value) || 1 })
                                }
                            />
                        </FormItem>
                        <FormItem
                            label="Storage (GB)"
                            invalid={!!formErrors.storage}
                            errorMessage={formErrors.storage}
                        >
                            <Input
                                type="number"
                                min="10"
                                placeholder="Storage in GB"
                                value={formData.storage.toString()}
                                onChange={(e) =>
                                    setFormData({ ...formData, storage: parseInt(e.target.value) || 10 })
                                }
                            />
                        </FormItem>
                        <FormItem>
                            <div className="flex gap-2 justify-end">
                                <Button
                                    variant="plain"
                                    onClick={handleDialogClose}
                                    disabled={submitting}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    variant="solid"
                                    onClick={handleSubmit}
                                    loading={submitting}
                                >
                                    Create VM
                                </Button>
                            </div>
                        </FormItem>
                    </FormContainer>
                </div>
            </Dialog>

            <Dialog
                isOpen={isViewDialogOpen}
                onClose={() => {
                    setIsViewDialogOpen(false)
                    setSelectedVm(null)
                }}
                width={600}
            >
                <div className="p-6">
                    <h4 className="mb-6">Virtual Machine Details</h4>
                    {selectedVm && (
                        <div className="space-y-4">
                            <div className="flex items-center gap-4 pb-4 border-b">
                                <TbServer className="text-4xl text-gray-500" />
                                <div>
                                    <h5 className="text-lg font-semibold">{selectedVm.name}</h5>
                                    <p className="text-gray-500">{selectedVm.os}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm text-gray-500">Status</label>
                                    <div className="mt-1">
                                        <Tag className={statusColor[selectedVm.status]}>
                                            {selectedVm.status.charAt(0).toUpperCase() + selectedVm.status.slice(1)}
                                        </Tag>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">IP Address</label>
                                    <p className="mt-1 font-semibold">{selectedVm.ipAddress}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">CPU Cores</label>
                                    <p className="mt-1 font-semibold">{selectedVm.cpu}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">RAM</label>
                                    <p className="mt-1 font-semibold">{selectedVm.ram} GB</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Storage</label>
                                    <p className="mt-1 font-semibold">{selectedVm.storage} GB</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Created At</label>
                                    <p className="mt-1">
                                        {selectedVm.createdAt 
                                            ? dayjs(selectedVm.createdAt).format('MMM DD, YYYY HH:mm')
                                            : 'N/A'}
                                    </p>
                                </div>
                                {selectedVm.lastStarted && (
                                    <div>
                                        <label className="text-sm text-gray-500">Last Started</label>
                                        <p className="mt-1">
                                            {dayjs(selectedVm.lastStarted).format('MMM DD, YYYY HH:mm')}
                                        </p>
                                    </div>
                                )}
                                {selectedVm.lastStopped && (
                                    <div>
                                        <label className="text-sm text-gray-500">Last Stopped</label>
                                        <p className="mt-1">
                                            {dayjs(selectedVm.lastStopped).format('MMM DD, YYYY HH:mm')}
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end pt-4 border-t">
                                <Button
                                    variant="solid"
                                    onClick={() => {
                                        setIsViewDialogOpen(false)
                                        setSelectedVm(null)
                                    }}
                                >
                                    Close
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </Dialog>

            {/* Confirm Start Dialog */}
            <Dialog
                isOpen={isConfirmStartDialogOpen}
                onClose={() => {
                    setIsConfirmStartDialogOpen(false)
                    setVmToAction(null)
                }}
                width={400}
            >
                <div className="p-6">
                    <h4 className="mb-4">Confirm Start Virtual Machine</h4>
                    {vmToAction && (
                        <div className="space-y-4">
                            <p className="text-gray-600">
                                Are you sure you want to start the virtual machine <strong>"{vmToAction.name}"</strong>?
                            </p>
                            <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded">
                                <div className="text-sm space-y-1">
                                    <div><span className="font-semibold">IP Address:</span> {vmToAction.ipAddress}</div>
                                    <div><span className="font-semibold">OS:</span> {vmToAction.os}</div>
                                </div>
                            </div>
                            <div className="flex gap-2 justify-end pt-4">
                                <Button
                                    variant="plain"
                                    onClick={() => {
                                        setIsConfirmStartDialogOpen(false)
                                        setVmToAction(null)
                                    }}
                                    disabled={loading}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    variant="solid"
                                    onClick={handleStart}
                                    loading={loading}
                                >
                                    Start VM
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </Dialog>

            {/* Confirm Stop Dialog */}
            <Dialog
                isOpen={isConfirmStopDialogOpen}
                onClose={() => {
                    setIsConfirmStopDialogOpen(false)
                    setVmToAction(null)
                }}
                width={400}
            >
                <div className="p-6">
                    <h4 className="mb-4">Confirm Stop Virtual Machine</h4>
                    {vmToAction && (
                        <div className="space-y-4">
                            <p className="text-gray-600">
                                Are you sure you want to stop the virtual machine <strong>"{vmToAction.name}"</strong>?
                            </p>
                            <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded border border-yellow-200 dark:border-yellow-800">
                                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                                    <strong>Warning:</strong> Stopping the virtual machine will shut it down. Any unsaved work may be lost.
                                </p>
                            </div>
                            <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded">
                                <div className="text-sm space-y-1">
                                    <div><span className="font-semibold">IP Address:</span> {vmToAction.ipAddress}</div>
                                    <div><span className="font-semibold">OS:</span> {vmToAction.os}</div>
                                </div>
                            </div>
                            <div className="flex gap-2 justify-end pt-4">
                                <Button
                                    variant="plain"
                                    onClick={() => {
                                        setIsConfirmStopDialogOpen(false)
                                        setVmToAction(null)
                                    }}
                                    disabled={loading}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    variant="solid"
                                    onClick={handleStop}
                                    loading={loading}
                                    className="bg-yellow-500 hover:bg-yellow-600 text-white"
                                >
                                    Stop VM
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </Dialog>

            {/* Confirm Disable Dialog */}
            <Dialog
                isOpen={isConfirmDisableDialogOpen}
                onClose={() => {
                    setIsConfirmDisableDialogOpen(false)
                    setVmToAction(null)
                }}
                width={400}
            >
                <div className="p-6">
                    <h4 className="mb-4">Confirm Disable Virtual Machine</h4>
                    {vmToAction && (
                        <div className="space-y-4">
                            <p className="text-gray-600">
                                Are you sure you want to disable the virtual machine <strong>"{vmToAction.name}"</strong>?
                            </p>
                            <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded border border-red-200 dark:border-red-800">
                                <p className="text-sm text-red-800 dark:text-red-200">
                                    <strong>Warning:</strong> Disabling the virtual machine will make it unavailable. You will need to re-enable it manually to use it again.
                                </p>
                            </div>
                            <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded">
                                <div className="text-sm space-y-1">
                                    <div><span className="font-semibold">IP Address:</span> {vmToAction.ipAddress}</div>
                                    <div><span className="font-semibold">OS:</span> {vmToAction.os}</div>
                                    <div><span className="font-semibold">Current Status:</span> 
                                        <Tag className={`ml-2 ${statusColor[vmToAction.status]}`}>
                                            {vmToAction.status.charAt(0).toUpperCase() + vmToAction.status.slice(1)}
                                        </Tag>
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-2 justify-end pt-4">
                                <Button
                                    variant="plain"
                                    onClick={() => {
                                        setIsConfirmDisableDialogOpen(false)
                                        setVmToAction(null)
                                    }}
                                    disabled={loading}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    variant="solid"
                                    onClick={handleDisable}
                                    loading={loading}
                                    className="bg-red-500 hover:bg-red-600 text-white"
                                >
                                    Disable VM
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </Dialog>
        </>
    )
}

export default VirtualMachines



