import { useState } from 'react'
import { Form } from '@/components/ui/Form'
import Input from '@/components/ui/Input'
import Dropdown from '@/components/ui/Dropdown'
import ConfirmDialog from '@/components/shared/ConfirmDialog'
import EllipsisButton from '@/components/shared/EllipsisButton'
import { useProjectsStore } from '../store/projectsStore'
import {
    TbPencil,
    TbCirclePlus,
    TbTrash,
    TbCircleXFilled,
} from 'react-icons/tb'
import { useForm, Controller } from 'react-hook-form'
import type { DraggableProvidedDragHandleProps } from '@hello-pangea/dnd'
import type { Columns } from '../types'

type ProjectColumnTitleProps = {
    dragHandleProps?: DraggableProvidedDragHandleProps | null
    title: string
}

type RenameFormProps = {
    title: string
    closeRenameForm: () => void
    columns: Columns
    ordered: string[]
    onEnter: (newColumns: Columns, newOrder: string[]) => void
}

type FormSchema = {
    title: string
}

const RenameForm = ({
    title,
    closeRenameForm,
    columns = {},
    ordered,
    onEnter,
}: RenameFormProps) => {
    const onFormSubmit = (value: FormSchema) => {
        const newTitle = value.title

        if (ordered.some((elm) => elm === newTitle)) {
            closeRenameForm()
            return
        }

        const newColumns = {}
        delete Object.assign(newColumns, columns, {
            [newTitle]: columns[title],
        })[title]

        const newOrder = ordered.map((elm) => {
            if (elm === title) {
                return newTitle
            }
            return elm
        })
        onEnter(newColumns, newOrder)
        closeRenameForm()
    }

    const { control, handleSubmit } = useForm<FormSchema>({
        defaultValues: {
            title,
        },
    })

    return (
        <>
            <Form onSubmit={handleSubmit(onFormSubmit)}>
                <Controller
                    name="title"
                    control={control}
                    rules={{ required: true }}
                    render={({ field }) => (
                        <Input type="text" autoComplete="off" {...field} />
                    )}
                />
            </Form>
        </>
    )
}

const ProjectColumnTitle = (props: ProjectColumnTitleProps) => {
    const { dragHandleProps, title } = props

    const {
        columns,
        ordered,
        openDialog,
        updateColumns,
        updateDialogView,
        setSelectedBoard,
        updateOrdered,
    } = useProjectsStore()

    const [renameActive, setRenameActive] = useState(false)
    const [confirmDeleteDialog, setConfirmDeleteDialog] = useState(false)

    const onRenameActive = () => {
        setRenameActive(true)
    }

    const onRenameDeactivate = () => {
        setRenameActive(false)
    }

    const onConfirmDeleteClose = () => {
        setConfirmDeleteDialog(false)
    }

    const onProjectDelete = () => {
        setConfirmDeleteDialog(true)
    }

    const onAddNewProject = () => {
        openDialog()
        updateDialogView('NEW_PROJECT')
        setSelectedBoard(title)
    }

    const onDelete = () => {
        const newOrder = ordered.filter((elm) => elm !== title)
        const newColumns: Columns = {}
        Object.assign(newColumns, columns)
        delete newColumns[title]
        updateOrdered(newOrder)
    }

    const handleEnter = (newColumns: Columns, newOrder: string[]) => {
        updateColumns(newColumns)
        updateOrdered(newOrder)
    }

    return (
        <div
            className="board-title px-5 py-4 flex justify-between items-center"
            {...dragHandleProps}
        >
            {renameActive ? (
                <>
                    <RenameForm
                        title={title}
                        closeRenameForm={onRenameDeactivate}
                        columns={columns as Columns}
                        ordered={ordered}
                        onEnter={handleEnter}
                    />
                    <TbCircleXFilled
                        className="cursor-pointer text-lg"
                        onClick={onRenameDeactivate}
                    />
                </>
            ) : (
                <>
                    <h6>{title}</h6>
                    <Dropdown
                        placement="bottom-end"
                        renderTitle={<EllipsisButton />}
                    >
                        <Dropdown.Item
                            eventKey="renameProject"
                            onClick={onRenameActive}
                        >
                            <span className="text-lg">
                                <TbPencil />
                            </span>
                            <span>Rename</span>
                        </Dropdown.Item>
                        <Dropdown.Item
                            eventKey="addProject"
                            onClick={onAddNewProject}
                        >
                            <span className="text-lg">
                                <TbCirclePlus />
                            </span>
                            <span>Add Project</span>
                        </Dropdown.Item>
                        <Dropdown.Item
                            eventKey="deleteProject"
                            onClick={onProjectDelete}
                        >
                            <span className="text-lg">
                                <TbTrash />
                            </span>
                            <span>Delete Project</span>
                        </Dropdown.Item>
                    </Dropdown>
                </>
            )}
            <ConfirmDialog
                isOpen={confirmDeleteDialog}
                type="danger"
                title="Delete Project"
                onClose={onConfirmDeleteClose}
                onRequestClose={onConfirmDeleteClose}
                onCancel={onConfirmDeleteClose}
                onConfirm={onDelete}
            >
                <p>
                    Are you sure you want to delete this project? All the projects
                    under this column will be deleted as well. This action cannot
                    be undone.
                </p>
            </ConfirmDialog>
        </div>
    )
}

export default ProjectColumnTitle

