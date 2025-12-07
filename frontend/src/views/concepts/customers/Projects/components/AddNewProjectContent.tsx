import { useState, useEffect } from 'react'
import { Form, FormItem } from '@/components/ui/Form'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Button from '@/components/ui/Button'
import { useProjectsStore } from '../store/projectsStore'
import { apiGetCustomersList } from '@/services/CustomersService'
import sleep from '@/utils/sleep'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import cloneDeep from 'lodash/cloneDeep'
import { createProjectObject } from '../utils'
import type { GetCustomersListResponse, Customer as CustomerType } from '@/views/concepts/customers/CustomerList/types'

type FormSchema = {
    title: string
    customerId?: string
}

type CustomerOption = {
    label: string
    value: string
}

const validationSchema = z.object({
    title: z.string().min(1, 'Project title is required!'),
    customerId: z.string().optional(),
})

const AddNewProjectContent = () => {
    const { columns, board, closeDialog, updateColumns, setSelectedBoard } =
        useProjectsStore()

    const [customers, setCustomers] = useState<CustomerOption[]>([])
    const [loadingCustomers, setLoadingCustomers] = useState(false)

    const {
        control,
        formState: { errors },
        handleSubmit,
    } = useForm<FormSchema>({
        defaultValues: {
            title: '',
            customerId: '',
        },
        resolver: zodResolver(validationSchema),
    })

    useEffect(() => {
        const fetchCustomers = async () => {
            setLoadingCustomers(true)
            try {
                const response = await apiGetCustomersList<GetCustomersListResponse, Record<string, unknown>>({
                    pageIndex: 0,
                    pageSize: 100,
                })
                if (response?.list) {
                    const customerOptions: CustomerOption[] = response.list
                        .filter((customer: CustomerType) => customer.id)
                        .map((customer: CustomerType) => ({
                            label: customer.name || customer.email || 'Unknown',
                            value: customer.id || '',
                        }))
                    setCustomers(customerOptions)
                }
            } catch (error) {
                console.error('Failed to fetch customers:', error)
            } finally {
                setLoadingCustomers(false)
            }
        }
        fetchCustomers()
    }, [])

    const onFormSubmit = async ({ title, customerId }: FormSchema) => {
        const data = columns
        const newProject = createProjectObject()
        newProject.name = title ? title : 'Untitled Project'
        if (customerId) {
            newProject.customerId = customerId
            const selectedCustomer = customers.find(c => c.value === customerId)
            if (selectedCustomer) {
                newProject.customer = {
                    id: customerId,
                    name: selectedCustomer.label,
                    email: '',
                }
            }
        }

        const newData = cloneDeep(data)
        newData[board].push(newProject)
        updateColumns(newData)
        closeDialog()
        await sleep(1000)
        setSelectedBoard('')
    }

    return (
        <div>
            <h5>Add New Project</h5>
            <div className="mt-8">
                <Form layout="vertical" onSubmit={handleSubmit(onFormSubmit)}>
                    <FormItem
                        label="Project title"
                        invalid={Boolean(errors.title)}
                        errorMessage={errors.title?.message}
                    >
                        <Controller
                            name="title"
                            control={control}
                            rules={{ required: true }}
                            render={({ field }) => (
                                <Input
                                    type="text"
                                    autoComplete="off"
                                    placeholder="Enter project title"
                                    {...field}
                                />
                            )}
                        />
                    </FormItem>
                    <FormItem
                        label="Customer"
                        invalid={Boolean(errors.customerId)}
                        errorMessage={errors.customerId?.message}
                    >
                        <Controller
                            name="customerId"
                            control={control}
                            render={({ field }) => (
                                <Select<CustomerOption>
                                    options={customers}
                                    isLoading={loadingCustomers}
                                    placeholder="Select a customer (optional)"
                                    value={customers.find(
                                        (option) => option.value === field.value,
                                    )}
                                    onChange={(option) =>
                                        field.onChange(option?.value || '')
                                    }
                                />
                            )}
                        />
                    </FormItem>
                    <FormItem>
                        <Button variant="solid" type="submit">
                            Add Project
                        </Button>
                    </FormItem>
                </Form>
            </div>
        </div>
    )
}

export default AddNewProjectContent

