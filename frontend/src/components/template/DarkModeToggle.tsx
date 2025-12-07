import { useCallback } from 'react'
import classNames from 'classnames'
import { RiSunLine, RiMoonClearLine } from 'react-icons/ri'
import useDarkMode from '@/utils/hooks/useDarkMode'
import withHeaderItem from '@/utils/hoc/withHeaderItem'
import type { CommonProps } from '@/@types/common'

const _DarkModeToggle = ({ className }: CommonProps) => {
    const [isDark, setIsDark] = useDarkMode()

    const onToggle = useCallback(() => {
        setIsDark(isDark ? 'light' : 'dark')
    }, [isDark, setIsDark])

    return (
        <div
            className={classNames('text-2xl cursor-pointer', className)}
            onClick={onToggle}
        >
            {isDark ? <RiSunLine /> : <RiMoonClearLine />}
        </div>
    )
}

const DarkModeToggle = withHeaderItem(_DarkModeToggle)

export default DarkModeToggle

