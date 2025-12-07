import { useEffect, useState, useRef } from 'react'
import { useProjectsStore } from '../store/projectsStore'
import Spinner from '@/components/ui/Spinner'
import Avatar from '@/components/ui/Avatar'
import Tooltip from '@/components/ui/Tooltip'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Dropdown from '@/components/ui/Dropdown'
import CloseButton from '@/components/ui/CloseButton'
import Tag from '@/components/ui/Tag'
import Tabs from '@/components/ui/Tabs'
import Badge from '@/components/ui/Badge'
import ScrollBar from '@/components/ui/ScrollBar'
import NoMedia from '@/assets/svg/NoMedia'
import UsersAvatarGroup from '@/components/shared/UsersAvatarGroup'
import dayjs from 'dayjs'
import cloneDeep from 'lodash/cloneDeep'
import { TbPlus, TbDownload, TbTrash } from 'react-icons/tb'
import isEmpty from 'lodash/isEmpty'
import { createUID, projectLabelColors, labelList } from '../utils'
import { Project, Comment, Member } from '../types'

interface TransformedComment extends Omit<Comment, 'date'> {
    date: Date
}

const { TabNav, TabList, TabContent } = Tabs

const createCommentObject = (message: string): TransformedComment => {
    return {
        id: createUID(10),
        name: 'Angelina Gotelli',
        src: '/img/avatars/thumb-1.jpg',
        message: message,
        date: new Date(),
    }
}

const ProjectContent = ({ onProjectClose }: { onProjectClose: () => void }) => {
    const { updateColumns, projectId, columns, boardMembers } =
        useProjectsStore()

    const [projectData, setProjectData] = useState<
        Partial<Omit<Project, 'comments'> & { comments: TransformedComment[] }>
    >({})
    const [loading, setLoading] = useState(false)

    const commentInput = useRef<HTMLInputElement>(null)

    const getProjectDetail = async () => {
        setLoading(true)
        let projectDetail = {}
        for (const key in columns) {
            if (Object.hasOwnProperty.call(columns, key)) {
                const board = columns[key]
                const result = board.find((project) => project.id === projectId)
                if (result) {
                    projectDetail = result
                }
            }
        }
        setProjectData(projectDetail)
        setLoading(false)
    }

    useEffect(() => {
        if (isEmpty(projectData)) {
            getProjectDetail()
        } else {
            onUpdateColumn()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [projectData, projectData])

    const submitComment = () => {
        if (commentInput.current) {
            const message = commentInput.current.value
            const comment = createCommentObject(message)
            const comments = cloneDeep(projectData.comments)
            comments?.push(comment)
            setProjectData((prevState) => ({
                ...prevState,
                ...{ comments: comments },
            }))
            commentInput.current.value = ''
        }
    }

    const onUpdateColumn = () => {
        const data = cloneDeep(columns)
        for (const key in data) {
            if (Object.hasOwnProperty.call(data, key)) {
                const project = data[key].find((elm) => elm.id === projectId)
                if (project) {
                    Object.assign(project, projectData)
                }
            }
        }
        updateColumns(data)
    }

    const onDeleteComment = (id: string) => {
        const comments = cloneDeep(projectData.comments)
        const newComments = comments?.filter((comment) => comment.id !== id)
        setProjectData((prevState) => ({
            ...prevState,
            ...{ comments: newComments },
        }))
    }

    if (loading) {
        return (
            <div className="text-center p-6">
                <Spinner />
            </div>
        )
    }

    return (
        <div className="project-content">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h4>{projectData.name}</h4>
                    {projectData.customer && (
                        <p className="text-sm text-gray-500 mt-1">
                            Customer: {projectData.customer.name}
                        </p>
                    )}
                </div>
                <CloseButton onClick={onProjectClose} />
            </div>

            <div className="mb-6">
                <p className="text-gray-600">{projectData.description}</p>
            </div>

            {projectData.labels && projectData.labels.length > 0 && (
                <div className="mb-6">
                    {projectData.labels.map((label, index) => (
                        <Tag
                            key={label + index}
                            className={`mr-2 rtl:ml-2 mb-2 ${projectLabelColors[label]}`}
                        >
                            {label}
                        </Tag>
                    ))}
                </div>
            )}

            <Tabs defaultValue="comments">
                <TabList>
                    <TabNav value="comments">Comments</TabNav>
                </TabList>
                <div className="p-4">
                    <TabContent value="comments">
                        <div className="mb-4">
                            <div className="flex gap-2">
                                <Input
                                    ref={commentInput}
                                    placeholder="Add a comment..."
                                    onPressEnter={submitComment}
                                />
                                <Button onClick={submitComment}>Post</Button>
                            </div>
                        </div>
                        <ScrollBar className="h-64">
                            {projectData.comments && projectData.comments.length > 0 ? (
                                projectData.comments.map((comment) => (
                                    <Card
                                        key={comment.id}
                                        className="mb-4"
                                        bodyClass="p-4"
                                    >
                                        <div className="flex items-start gap-3">
                                            <Avatar
                                                shape="circle"
                                                src={comment.src}
                                            />
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between mb-2">
                                                    <div>
                                                        <p className="font-semibold">
                                                            {comment.name}
                                                        </p>
                                                        <p className="text-sm text-gray-500">
                                                            {dayjs(comment.date).format('MMM DD, YYYY')}
                                                        </p>
                                                    </div>
                                                    <Button
                                                        size="sm"
                                                        variant="plain"
                                                        icon={<TbTrash />}
                                                        onClick={() =>
                                                            onDeleteComment(comment.id)
                                                        }
                                                    />
                                                </div>
                                                <p>{comment.message}</p>
                                            </div>
                                        </div>
                                    </Card>
                                ))
                            ) : (
                                <p className="text-center text-gray-500 py-8">
                                    No comments yet
                                </p>
                            )}
                        </ScrollBar>
                    </TabContent>
                </div>
            </Tabs>
        </div>
    )
}

export default ProjectContent

