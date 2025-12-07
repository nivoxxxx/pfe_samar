import { CONCEPTS_PREFIX_PATH } from '@/constants/route.constant'
import {
    NAV_ITEM_TYPE_ITEM,
    NAV_ITEM_TYPE_COLLAPSE,
} from '@/constants/navigation.constant'
import { ADMIN, USER } from '@/constants/roles.constant'
import type { NavigationTree } from '@/@types/navigation'

const customersNavigationConfig: NavigationTree[] = [
    {
        key: 'customers',
        path: '',
        title: 'Customers',
        translateKey: 'nav.customers',
        icon: 'customers',
        type: NAV_ITEM_TYPE_COLLAPSE,
        authority: [ADMIN, USER],
        meta: {
            description: {
                translateKey: 'nav.customersDesc',
                label: 'Manage customers and projects',
            },
        },
        subMenu: [
            {
                key: 'customers.customerList',
                path: `${CONCEPTS_PREFIX_PATH}/customers/customer-list`,
                title: 'Customer List',
                translateKey: 'nav.conceptsCustomers.customerList',
                icon: 'customerList',
                type: NAV_ITEM_TYPE_ITEM,
                authority: [ADMIN, USER],
                subMenu: [],
            },
            {
                key: 'customers.projects',
                path: `${CONCEPTS_PREFIX_PATH}/customers/projects`,
                title: 'Projects',
                translateKey: 'nav.customersProjects.projects',
                icon: 'projectScrumBoard',
                type: NAV_ITEM_TYPE_ITEM,
                authority: [ADMIN, USER],
                meta: {
                    description: {
                        translateKey: 'nav.customersProjects.projectsDesc',
                        label: 'Manage and create projects with customer assignment',
                    },
                },
                subMenu: [],
            },
        ],
    },
]

export default customersNavigationConfig

