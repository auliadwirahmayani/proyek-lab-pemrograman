import {
  Brain,
  Code2,
  Cog,
  Landmark,
  Languages,
  LineChart,
  Scale,
  Sigma,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react'
import type { CategoryId } from '@/data/fixtures'

const icons: Record<CategoryId, LucideIcon> = {
  'teknik-sains': Cog,
  kedokteran: Stethoscope,
  'ekonomi-bisnis': LineChart,
  hukum: Scale,
  'ilmu-komputer': Code2,
  psikologi: Brain,
  'matematika-statistika': Sigma,
  'sosial-politik': Landmark,
  'bahasa-sastra': Languages,
}

export function CategoryIcon({ id, className }: { id: CategoryId; className?: string }) {
  const Icon = icons[id]
  return <Icon className={className} aria-hidden="true" />
}
