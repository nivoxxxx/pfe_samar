import { create } from 'zustand'
import type { Members, Columns } from '../types'

type View = 'NEW_COLUMN' | 'PROJECT' | 'ADD_MEMBER' | 'NEW_PROJECT' | ''

export type ProjectsState = {
    columns: Columns
    ordered: string[]
    boardMembers: Members
    allMembers: Members
    dialogOpen: boolean
    dialogView: View
    projectId: string
    board: string
}

type ProjectsAction = {
    updateOrdered: (payload: string[]) => void
    updateColumns: (payload: Columns) => void
    updateBoardMembers: (payload: Members) => void
    updateAllMembers: (payload: Members) => void
    openDialog: () => void
    closeDialog: () => void
    resetView: () => void
    updateDialogView: (payload: View) => void
    setSelectedProjectId: (payload: string) => void
    setSelectedBoard: (payload: string) => void
}

const initialState: ProjectsState = {
    columns: {},
    ordered: [],
    boardMembers: [],
    allMembers: [],
    dialogOpen: false,
    dialogView: '',
    projectId: '',
    board: '',
}

export const useProjectsStore = create<ProjectsState & ProjectsAction>(
    (set) => ({
        ...initialState,
        updateOrdered: (payload) =>
            set(() => {
                return { ordered: payload }
            }),
        updateColumns: (payload) => set(() => ({ columns: payload })),
        updateBoardMembers: (payload) => set(() => ({ boardMembers: payload })),
        updateAllMembers: (payload) => set(() => ({ allMembers: payload })),
        openDialog: () => set({ dialogOpen: true }),
        closeDialog: () =>
            set({
                dialogOpen: false,
            }),
        resetView: () =>
            set({
                projectId: '',
                board: '',
                dialogView: '',
            }),
        updateDialogView: (payload) => set(() => ({ dialogView: payload })),
        setSelectedProjectId: (payload) => set(() => ({ projectId: payload })),
        setSelectedBoard: (payload) => set(() => ({ board: payload })),
    }),
)

