import { useMemo } from 'react'
import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import Badge from '@/components/ui/Badge'
import {
    flexRender,
    getCoreRowModel,
    getSortedRowModel,
    useReactTable,
    createColumnHelper,
} from '@tanstack/react-table'
import { NumericFormat } from 'react-number-format'
import { countryList } from '@/constants/countries.constant'
import dayjs from 'dayjs'

type OrderHistory = {
    id: string
    item: string
    status: string
    amount: number
    date: number
}

type BillingSectionProps = {
    data: Partial<{
        orderHistory: OrderHistory[]
        personalInfo: {
            address: string
            postcode: string
            city: string
            country: string
        }
    }>
}

const { Tr, Td, TBody } = Table

const statusColor: Record<string, string> = {
    paid: 'bg-emerald-500',
    pending: 'bg-amber-400',
}

const columnHelper = createColumnHelper<OrderHistory>()

const columns = [
    columnHelper.accessor('item', {
        header: 'Product',
        cell: (props) => {
            const row = props.row.original
            return (
                <div className="flex items-center gap-2">
                    <span className="font-semibold">{row.item}</span>
                </div>
            )
        },
    }),
    columnHelper.accessor('status', {
        header: 'Status',
        cell: (props) => {
            const row = props.row.original
            return (
                <div className="flex items-center gap-2">
                    <Badge className={statusColor[row.status]} />
                    <span className="heading-text font-bold capitalize">
                        {row.status}
                    </span>
                </div>
            )
        },
    }),
    columnHelper.accessor('date', {
        header: 'Date',
        cell: (props) => {
            const row = props.row.original
            return (
                <div className="flex items-center">
                    {dayjs.unix(row.date).format('MM/DD/YYYY')}
                </div>
            )
        },
    }),
    columnHelper.accessor('amount', {
        header: 'Amount',
        cell: (props) => {
            const row = props.row.original
            return (
                <div className="flex items-center">
                    <NumericFormat
                        displayType="text"
                        value={(Math.round(row.amount * 100) / 100).toFixed(2)}
                        prefix={'$'}
                        thousandSeparator={true}
                    />
                </div>
            )
        },
    }),
]

const BillingSection = ({ data }: BillingSectionProps) => {
    const table = useReactTable({
        data: data.orderHistory || [],
        columns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
    })

    const countryName = useMemo(() => {
        return countryList.find(
            (country) => country.value === data.personalInfo?.country,
        )?.label
    }, [data.personalInfo?.country])

    return (
        <>
            <h6 className="mb-4">Purchase history</h6>
            <Table>
                <TBody>
                    {table
                        .getRowModel()
                        .rows.slice(0, 10)
                        .map((row) => {
                            return (
                                <Tr key={row.id}>
                                    {row.getVisibleCells().map((cell) => {
                                        return (
                                            <Td key={cell.id}>
                                                {flexRender(
                                                    cell.column.columnDef.cell,
                                                    cell.getContext(),
                                                )}
                                            </Td>
                                        )
                                    })}
                                </Tr>
                            )
                        })}
                </TBody>
            </Table>
            <h6 className="mt-8">Addresses</h6>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                <Card>
                    <div className="font-bold heading-text">
                        Billing Address
                    </div>
                    <div className="mt-4 flex flex-col gap-1 font-semibold">
                        <span>{data.personalInfo?.address}</span>
                        <span>{data.personalInfo?.city}</span>
                        <span>{data.personalInfo?.postcode}</span>
                        <span>{countryName}</span>
                    </div>
                </Card>
                <Card>
                    <div className="font-bold heading-text">
                        Delivery Address
                    </div>
                    <div className="mt-4 flex flex-col gap-1 font-semibold">
                        <span>{data.personalInfo?.address}</span>
                        <span>{data.personalInfo?.city}</span>
                        <span>{data.personalInfo?.postcode}</span>
                        <span>{countryName}</span>
                    </div>
                </Card>
            </div>
        </>
    )
}

export default BillingSection
