// import { useContext } from 'react'
import VerseOfTheDayCard from '../../../components/cards/VerseOfTheDayCard'
import CurrentWeatherCard from '../../cards/CurrentWeatherCard'
import { TasksCard } from '../../cards/TasksCard'
import { TrackerCard } from '../../cards/TrackerCard'
import { LinksCard } from '../../cards/LinksCard'
import { QuotesCard } from '../../cards/QuotesCard'
import { JournalCard } from '../../cards/JournalCard'
import { type Tool } from '../../common/Sidebar'
import styles from './Dashboard.module.css'

interface DashboardProps {
  onNavigate?: (tool: Tool) => void
}

function Dashboard({ onNavigate }: DashboardProps) {
 return (
    <div className={styles.dashboard}>
      <div className={styles.dashboardColumn}>
        <div className={styles.journal}><JournalCard onNavigate={onNavigate} /></div>
        <div className={styles.tasks}><TasksCard onNavigate={onNavigate} /></div>
        <div className={styles.goals}><TrackerCard onNavigate={onNavigate} /></div>
      </div>
      <div className={styles.dashboardColumn}>
        <div className={styles.verse}><VerseOfTheDayCard /></div>
        <div className={styles.quote}><QuotesCard onNavigate={onNavigate} /></div>
        <div className={styles.weather}><CurrentWeatherCard /></div>
        <div className={styles.links}><LinksCard onNavigate={onNavigate} /></div>
      </div>
    </div>
  )
}

export default Dashboard
