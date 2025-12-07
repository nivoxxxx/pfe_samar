import { useState, useEffect, useMemo } from 'react'
import Container from '@/components/shared/Container'
import AdaptiveCard from '@/components/shared/AdaptiveCard'
import Button from '@/components/ui/Button'
import DataTable from '@/components/shared/DataTable'
import Avatar from '@/components/ui/Avatar'
import Tag from '@/components/ui/Tag'
import Dialog from '@/components/ui/Dialog'
import Input from '@/components/ui/Input'
import Tooltip from '@/components/ui/Tooltip'
import DebouceInput from '@/components/shared/DebouceInput'
import { FormContainer, FormItem } from '@/components/ui/Form'
import Select from '@/components/ui/Select'
import Notification from '@/components/ui/Notification'
import { apiGetAdmins, apiCreateAdmin, apiUpdateAdmin, type AdminUser } from '@/services/UsersService'
import type { ColumnDef, OnSortParam } from '@/components/shared/DataTable'
import toast from '@/components/ui/toast'
import { HiOutlinePlus } from 'react-icons/hi'
import { TbRefresh, TbSearch, TbEye, TbTrash, TbCopy, TbEdit } from 'react-icons/tb'
import dayjs from 'dayjs'
import cloneDeep from 'lodash/cloneDeep'

// Available roles for admin assignment
const AVAILABLE_ROLES = [
    { value: 'admin', label: 'Admin' },
    { value: 'pre-sales', label: 'Pre-Sales' },
    { value: 'sales', label: 'Sales' },
    { value: 'vm-manager', label: 'VM Manager' },
]

// Generate a random 8-character password
const generatePassword = (): string => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*'
    let password = ''
    // Ensure at least one of each: uppercase, lowercase, number, special char
    password += chars[Math.floor(Math.random() * 26)] // uppercase
    password += chars[26 + Math.floor(Math.random() * 26)] // lowercase
    password += chars[52 + Math.floor(Math.random() * 10)] // number
    password += chars[62 + Math.floor(Math.random() * 8)] // special char
    // Fill remaining 4 characters randomly
    for (let i = 4; i < 8; i++) {
        password += chars[Math.floor(Math.random() * chars.length)]
    }
    // Shuffle the password
    return password.split('').sort(() => Math.random() - 0.5).join('')
}

const statusColor: Record<string, string> = {
    active: 'bg-emerald-200 dark:bg-emerald-200 text-gray-900 dark:text-gray-900',
    inactive: 'bg-gray-200 dark:bg-gray-200 text-gray-900 dark:text-gray-900',
    blocked: 'bg-red-200 dark:bg-red-200 text-gray-900 dark:text-gray-900',
}

const Users = () => {
    const [admins, setAdmins] = useState<AdminUser[]>([])
    const [allAdmins, setAllAdmins] = useState<AdminUser[]>([])
    const [loading, setLoading] = useState(false)
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        name: '',
        roles: [] as Array<{ value: string; label: string }>,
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
    const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
    const [selectedAdmin, setSelectedAdmin] = useState<AdminUser | null>(null)
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
    const [editFormData, setEditFormData] = useState({
        id: '',
        email: '',
        name: '',
        roles: [] as Array<{ value: string; label: string }>,
    })
    const [editFormErrors, setEditFormErrors] = useState<Record<string, string>>({})

    const fetchAdmins = async () => {
        setLoading(true)
        try {
            // Fetch all admins first (we'll paginate client-side for now)
            const response = await apiGetAdmins({
                page: 1,
                limit: 1000, // Get all for client-side filtering
            })
            if (response.success) {
                setAllAdmins(response.data.admins)
                setTableData((prev) => ({
                    ...prev,
                    total: response.data.pagination.total,
                }))
            }
        } catch (error: any) {
            const message = error.response?.data?.message || error.message || 'Failed to fetch admins'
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

    // Filter and paginate admins client-side
    useEffect(() => {
        let filtered = allAdmins

        // Apply search filter
        if (tableData.query) {
            const query = tableData.query.toLowerCase()
            filtered = allAdmins.filter(
                (admin) =>
                    admin.email.toLowerCase().includes(query) ||
                    admin.name?.toLowerCase().includes(query)
            )
        }

        // Apply pagination
        const startIndex = (tableData.pageIndex - 1) * tableData.pageSize
        const endIndex = startIndex + tableData.pageSize
        const paginated = filtered.slice(startIndex, endIndex)

        setAdmins(paginated)
        setTableData((prev) => ({
            ...prev,
            total: filtered.length,
        }))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [allAdmins, tableData.query, tableData.pageIndex, tableData.pageSize])

    const handleSearch = (value: string) => {
        const newTableData = cloneDeep(tableData)
        newTableData.query = value
        newTableData.pageIndex = 1
        setTableData(newTableData)
    }

    const handleRefresh = async () => {
        setLoading(true)
        try {
            const response = await apiGetAdmins({
                page: 1,
                limit: 1000,
            })
            if (response.success) {
                setAllAdmins(response.data.admins)
                setTableData((prev) => ({
                    ...prev,
                    total: response.data.pagination.total,
                }))
                toast.push(
                    <Notification type="success" title="Success" closable>
                        Admins list refreshed successfully
                    </Notification>,
                    {
                        placement: 'top-center',
                    }
                )
            }
        } catch (error: any) {
            const message = error.response?.data?.message || error.message || 'Failed to refresh admins'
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

    const handleViewAdmin = (admin: AdminUser) => {
        setSelectedAdmin(admin)
        setIsViewDialogOpen(true)
    }

    const handleEditAdmin = (admin: AdminUser) => {
        setEditFormData({
            id: admin.id,
            email: admin.email,
            name: admin.name,
            roles: admin.roles.map(role => ({
                value: role,
                label: AVAILABLE_ROLES.find(r => r.value === role)?.label || role,
            })),
        })
        setEditFormErrors({})
        setIsEditDialogOpen(true)
    }

    const handleEditDialogClose = () => {
        setIsEditDialogOpen(false)
        setEditFormData({ id: '', email: '', name: '', roles: [] })
        setEditFormErrors({})
    }

    const validateEditForm = () => {
        const errors: Record<string, string> = {}
        
        if (!editFormData.email.trim()) {
            errors.email = 'Email is required'
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editFormData.email)) {
            errors.email = 'Invalid email format'
        }

        if (!editFormData.name.trim()) {
            errors.name = 'Full name is required'
        }

        if (!editFormData.roles || editFormData.roles.length === 0) {
            errors.roles = 'At least one role must be selected'
        }

        setEditFormErrors(errors)
        return Object.keys(errors).length === 0
    }

    const handleUpdateSubmit = async () => {
        if (!validateEditForm()) {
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
            const response = await apiUpdateAdmin(editFormData.id, {
                email: editFormData.email.trim(),
                name: editFormData.name.trim(),
                roles: editFormData.roles.map(role => role.value),
            })

            if (response.success) {
                toast.push(
                    <Notification type="success" title="Success" closable>
                        Admin updated successfully
                    </Notification>,
                    {
                        placement: 'top-center',
                    }
                )
                setIsEditDialogOpen(false)
                setEditFormData({ id: '', email: '', name: '', roles: [] })
                setEditFormErrors({})
                fetchAdmins()
            }
        } catch (error: any) {
            const message = error.response?.data?.message || error.message || 'Failed to update admin'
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

    useEffect(() => {
        fetchAdmins()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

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

    const validateForm = () => {
        const errors: Record<string, string> = {}
        
        if (!formData.email.trim()) {
            errors.email = 'Email is required'
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            errors.email = 'Invalid email format'
        }

        if (!formData.password) {
            errors.password = 'Password is required'
        } else if (formData.password.length < 8) {
            errors.password = 'Password must be at least 8 characters long'
        }

        if (!formData.name.trim()) {
            errors.name = 'Full name is required'
        }

        if (!formData.roles || formData.roles.length === 0) {
            errors.roles = 'At least one role must be selected'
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
            const rolesArray = formData.roles.map(role => role.value)
            const requestData = {
                email: formData.email.trim(),
                password: formData.password,
                name: formData.name.trim(),
                roles: rolesArray,
            }
            
            const response = await apiCreateAdmin(requestData)

            if (response.success) {
                toast.push(
                    <Notification type="success" title="Success" closable>
                        Admin created successfully
                    </Notification>,
                    {
                        placement: 'top-center',
                    }
                )
                setIsAddDialogOpen(false)
                setFormData({ email: '', password: '', name: '', roles: [] })
                setFormErrors({})
                fetchAdmins()
            }
        } catch (error: any) {
            const message = error.response?.data?.message || error.message || 'Failed to create admin'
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

    const handleCopyPassword = async () => {
        try {
            await navigator.clipboard.writeText(formData.password)
            toast.push(
                <Notification type="success" title="Copied!" closable>
                    Password copied to clipboard
                </Notification>,
                {
                    placement: 'top-center',
                }
            )
        } catch (error) {
            toast.push(
                <Notification type="danger" title="Error" closable>
                    Failed to copy password to clipboard
                </Notification>,
                {
                    placement: 'top-center',
                }
            )
        }
    }

    const handleDialogOpen = () => {
        const newPassword = generatePassword()
        setIsAddDialogOpen(true)
        setFormData({ email: '', password: newPassword, name: '', roles: [] })
        setFormErrors({})
    }

    const handleDialogClose = () => {
        setIsAddDialogOpen(false)
        setFormData({ email: '', password: '', name: '', roles: [] })
        setFormErrors({})
    }

    const columns: ColumnDef<AdminUser>[] = useMemo(
        () => [
            {
                header: 'Admin',
                accessorKey: 'name',
                cell: (props) => {
                    const row = props.row.original
                    return (
                        <div className="flex items-center">
                            <Avatar
                                size={40}
                                shape="circle"
                                className="bg-primary"
                            >
                                {row.name?.[0]?.toUpperCase() || row.email[0]?.toUpperCase()}
                            </Avatar>
                            <div className="ml-3 rtl:mr-3">
                                <div className="font-semibold text-gray-900 dark:text-gray-100">
                                    {row.name || 'N/A'}
                                </div>
                                <div className="text-sm text-gray-500">{row.email}</div>
                            </div>
                        </div>
                    )
                },
            },
            {
                header: 'Status',
                accessorKey: 'status',
                cell: (props) => {
                    const status = props.row.original.status || 'active'
                    return (
                        <Tag className={statusColor[status] || statusColor.active}>
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                        </Tag>
                    )
                },
            },
            {
                header: 'Roles',
                accessorKey: 'roles',
                cell: (props) => {
                    const roles = props.row.original.roles || []
                    return (
                        <div className="flex gap-1 flex-wrap">
                            {roles.map((role) => (
                                <Tag key={role} className="bg-blue-200 dark:bg-blue-200 text-gray-900 dark:text-gray-900">
                                    {role}
                                </Tag>
                            ))}
                        </div>
                    )
                },
            },
            {
                header: 'Email Verified',
                accessorKey: 'emailVerified',
                cell: (props) => {
                    const verified = props.row.original.emailVerified
                    return (
                        <Tag className={verified ? statusColor.active : 'bg-gray-200 dark:bg-gray-200 text-gray-900 dark:text-gray-900'}>
                            {verified ? 'Verified' : 'Not Verified'}
                        </Tag>
                    )
                },
            },
            {
                header: 'Last Login',
                accessorKey: 'metadata.lastLogin',
                cell: (props) => {
                    const lastLogin = props.row.original.metadata?.lastLogin
                    return lastLogin ? dayjs(lastLogin).format('MMM DD, YYYY HH:mm') : 'Never'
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
                    const admin = props.row.original
                    return (
                        <div className="flex items-center justify-end gap-2">
                            <Tooltip title="View Details">
                                <div
                                    className="text-xl cursor-pointer select-none font-semibold hover:text-primary"
                                    role="button"
                                    onClick={() => handleViewAdmin(admin)}
                                >
                                    <TbEye />
                                </div>
                            </Tooltip>
                            <Tooltip title="Edit Admin">
                                <div
                                    className="text-xl cursor-pointer select-none font-semibold hover:text-primary"
                                    role="button"
                                    onClick={() => handleEditAdmin(admin)}
                                >
                                    <TbEdit />
                                </div>
                            </Tooltip>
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
                                <h3>Platform Admins</h3>
                                <p className="text-gray-500 text-sm mt-1">
                                    Manage platform administrators ({tableData.total} total)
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
                                    Add Admin
                                </Button>
                            </div>
                        </div>

                        <div className="flex flex-col md:flex-row md:items-center gap-2 mb-4">
                            <DebouceInput
                                className="max-w-md"
                                placeholder="Search admins by email or name..."
                                prefix={<TbSearch className="text-lg" />}
                                onDebounceChange={handleSearch}
                            />
                        </div>

                        <DataTable
                            skeletonAvatarColumns={[0]}
                            skeletonAvatarProps={{ width: 40, height: 40 }}
                            columns={columns}
                            data={admins}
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
                    <h4 className="mb-6">Add New Admin</h4>
                    <FormContainer>
                        <FormItem
                            label="Email"
                            invalid={!!formErrors.email}
                            errorMessage={formErrors.email}
                        >
                            <Input
                                type="email"
                                placeholder="admin@example.com"
                                value={formData.email}
                                onChange={(e) =>
                                    setFormData({ ...formData, email: e.target.value })
                                }
                            />
                        </FormItem>
                        <FormItem
                            label="Password"
                            invalid={!!formErrors.password}
                            errorMessage={formErrors.password}
                        >
                            <div className="flex gap-2">
                                <Input
                                    type="text"
                                    placeholder="Auto-generated password"
                                    value={formData.password}
                                    disabled
                                    className="flex-1"
                                />
                                <Button
                                    type="button"
                                    variant="plain"
                                    size="sm"
                                    icon={<TbCopy />}
                                    onClick={handleCopyPassword}
                                    title="Copy password"
                                />
                            </div>
                            <div className="mt-2 text-xs text-gray-500">
                                A secure 8-character password has been auto-generated
                            </div>
                        </FormItem>
                        <FormItem
                            label="Full Name"
                            invalid={!!formErrors.name}
                            errorMessage={formErrors.name}
                        >
                            <Input
                                placeholder="Enter full name"
                                value={formData.name}
                                onChange={(e) =>
                                    setFormData({ ...formData, name: e.target.value })
                                }
                            />
                        </FormItem>
                        <FormItem
                            label="Roles"
                            invalid={!!formErrors.roles}
                            errorMessage={formErrors.roles}
                        >
                            <Select
                                isMulti
                                placeholder="Select roles..."
                                options={AVAILABLE_ROLES}
                                value={formData.roles}
                                onChange={(selected) =>
                                    setFormData({ 
                                        ...formData, 
                                        roles: (selected as Array<{ value: string; label: string }>) || [] 
                                    })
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
                                    Create Admin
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
                    setSelectedAdmin(null)
                }}
                width={600}
            >
                <div className="p-6">
                    <h4 className="mb-6">Admin Details</h4>
                    {selectedAdmin && (
                        <div className="space-y-4">
                            <div className="flex items-center gap-4 pb-4 border-b">
                                <Avatar
                                    size={60}
                                    shape="circle"
                                    className="bg-primary"
                                >
                                    {selectedAdmin.name?.[0]?.toUpperCase() || selectedAdmin.email[0]?.toUpperCase()}
                                </Avatar>
                                <div>
                                    <h5 className="text-lg font-semibold">{selectedAdmin.name || 'N/A'}</h5>
                                    <p className="text-gray-500">{selectedAdmin.email}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm text-gray-500">Status</label>
                                    <div className="mt-1">
                                        <Tag className={statusColor[selectedAdmin.status] || statusColor.active}>
                                            {selectedAdmin.status?.charAt(0).toUpperCase() + selectedAdmin.status?.slice(1) || 'Active'}
                                        </Tag>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Email Verified</label>
                                    <div className="mt-1">
                                        <Tag className={selectedAdmin.emailVerified ? statusColor.active : 'bg-gray-200 dark:bg-gray-200 text-gray-900 dark:text-gray-900'}>
                                            {selectedAdmin.emailVerified ? 'Verified' : 'Not Verified'}
                                        </Tag>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Roles</label>
                                    <div className="mt-1 flex gap-1 flex-wrap">
                                        {selectedAdmin.roles?.map((role) => (
                                            <Tag key={role} className="bg-blue-200 dark:bg-blue-200 text-gray-900 dark:text-gray-900">
                                                {role}
                                            </Tag>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Login Count</label>
                                    <p className="mt-1 font-semibold">{selectedAdmin.metadata?.loginCount || 0}</p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Last Login</label>
                                    <p className="mt-1">
                                        {selectedAdmin.metadata?.lastLogin 
                                            ? dayjs(selectedAdmin.metadata.lastLogin).format('MMM DD, YYYY HH:mm')
                                            : 'Never'}
                                    </p>
                                </div>
                                <div>
                                    <label className="text-sm text-gray-500">Created At</label>
                                    <p className="mt-1">
                                        {selectedAdmin.createdAt 
                                            ? dayjs(selectedAdmin.createdAt).format('MMM DD, YYYY HH:mm')
                                            : 'N/A'}
                                    </p>
                                </div>
                            </div>

                            {selectedAdmin.profile && (
                                <div className="pt-4 border-t">
                                    <h6 className="font-semibold mb-3">Profile Information</h6>
                                    <div className="grid grid-cols-2 gap-4">
                                        {selectedAdmin.profile.department && (
                                            <div>
                                                <label className="text-sm text-gray-500">Department</label>
                                                <p className="mt-1">{selectedAdmin.profile.department}</p>
                                            </div>
                                        )}
                                        {selectedAdmin.profile.jobTitle && (
                                            <div>
                                                <label className="text-sm text-gray-500">Job Title</label>
                                                <p className="mt-1">{selectedAdmin.profile.jobTitle}</p>
                                            </div>
                                        )}
                                        {selectedAdmin.profile.phone && (
                                            <div>
                                                <label className="text-sm text-gray-500">Phone</label>
                                                <p className="mt-1">{selectedAdmin.profile.phone}</p>
                                            </div>
                                        )}
                                        {selectedAdmin.profile.timezone && (
                                            <div>
                                                <label className="text-sm text-gray-500">Timezone</label>
                                                <p className="mt-1">{selectedAdmin.profile.timezone}</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="flex justify-end pt-4 border-t">
                                <Button
                                    variant="solid"
                                    onClick={() => {
                                        setIsViewDialogOpen(false)
                                        setSelectedAdmin(null)
                                    }}
                                >
                                    Close
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </Dialog>

            <Dialog
                isOpen={isEditDialogOpen}
                onClose={handleEditDialogClose}
                width={500}
            >
                <div className="p-6">
                    <h4 className="mb-6">Edit Admin</h4>
                    <FormContainer>
                        <FormItem
                            label="Email"
                            invalid={!!editFormErrors.email}
                            errorMessage={editFormErrors.email}
                        >
                            <Input
                                type="email"
                                placeholder="admin@example.com"
                                value={editFormData.email}
                                onChange={(e) =>
                                    setEditFormData({ ...editFormData, email: e.target.value })
                                }
                            />
                        </FormItem>
                        <FormItem
                            label="Full Name"
                            invalid={!!editFormErrors.name}
                            errorMessage={editFormErrors.name}
                        >
                            <Input
                                placeholder="Enter full name"
                                value={editFormData.name}
                                onChange={(e) =>
                                    setEditFormData({ ...editFormData, name: e.target.value })
                                }
                            />
                        </FormItem>
                        <FormItem
                            label="Roles"
                            invalid={!!editFormErrors.roles}
                            errorMessage={editFormErrors.roles}
                        >
                            <Select
                                isMulti
                                placeholder="Select roles..."
                                options={AVAILABLE_ROLES}
                                value={editFormData.roles}
                                onChange={(selected) =>
                                    setEditFormData({ 
                                        ...editFormData, 
                                        roles: (selected as Array<{ value: string; label: string }>) || [] 
                                    })
                                }
                            />
                        </FormItem>
                        <FormItem>
                            <div className="flex gap-2 justify-end">
                                <Button
                                    variant="plain"
                                    onClick={handleEditDialogClose}
                                    disabled={submitting}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    variant="solid"
                                    onClick={handleUpdateSubmit}
                                    loading={submitting}
                                >
                                    Update Admin
                                </Button>
                            </div>
                        </FormItem>
                    </FormContainer>
                </div>
            </Dialog>
        </>
    )
}

export default Users

