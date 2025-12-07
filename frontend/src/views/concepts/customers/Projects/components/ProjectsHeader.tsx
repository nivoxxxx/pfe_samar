import Button from '@/components/ui/Button'
import UsersAvatarGroup from '@/components/shared/UsersAvatarGroup'
import { useProjectsStore } from '../store/projectsStore'
import { TbUserPlus, TbSettings, TbPlus } from 'react-icons/tb'
import { useNavigate } from 'react-router'
import type { Member } from '../types'

const ProjectsHeader = ({
    boardMembers = [],
}: {
    boardMembers: Member[]
}) => {
    const navigate = useNavigate()

    const { updateDialogView, openDialog } = useProjectsStore()

    const onAddMember = () => {
        updateDialogView('ADD_MEMBER')
        openDialog()
    }

    const handleAddNewProject = () => {
        updateDialogView('NEW_COLUMN')
        openDialog()
    }

    return (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
                <h3>Projects</h3>
                <p className="font-semibold">Manage and create customer projects</p>
            </div>
            <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-4">
                <div className="flex flex-col md:flex-row md:items-center gap-4">
                    <UsersAvatarGroup
                        className="flex items-center"
                        avatarProps={{ size: 35 }}
                        users={boardMembers}
                    />
                    <div className="flex items-center gap-2">
                        <Button
                            size="sm"
                            icon={<TbUserPlus />}
                            onClick={onAddMember}
                        />
                        <Button
                            size="sm"
                            icon={<TbSettings />}
                            onClick={() =>
                                navigate('/concepts/account/settings')
                            }
                        />
                        <Button
                            size="sm"
                            icon={<TbPlus />}
                            onClick={handleAddNewProject}
                        >
                            <span>New Project</span>
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ProjectsHeader

