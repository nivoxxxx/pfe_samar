export interface Comment {
    id: string
    name: string
    src: string
    message: string
    date: number
}

export type Member = {
    id: string
    name: string
    email: string
    img: string
}

export type Customer = {
    id: string
    name: string
    email: string
}

export type Project = {
    id: string
    name: string
    description: string
    cover: string
    customerId?: string
    customer?: Customer
    members?: Member[]
    labels?: string[]
    attachments?: {
        id: string
        name: string
        src: string
        size: string
    }[]
    comments?: Comment[]
    dueDate: number | null
}

export type Members = Member[]

export type Columns = Record<string, Project[]>

export type GetProjectsResponse = Columns

export type GetProjectMembersResponse = {
    participantMembers: Members
    allMembers: Members
}

