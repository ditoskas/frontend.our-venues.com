import type { PublicCelebration } from '@/lib/api/celebrations'

/**
 * Who the celebration is about, for the monogram and headers: the couple's
 * first names for a wedding; the baby's name for a Christening once the admin
 * has set it (`childName`), else the parents' names. `name2` is empty when
 * there's a single name — `Monogram` then shows one initial.
 */
export function celebrationNames(celebration: Pick<PublicCelebration, 'type' | 'childName' | 'coupleInfo'>): {
  name1: string
  name2: string
} {
  if (celebration.type === 'Christening' && celebration.childName) {
    return { name1: celebration.childName, name2: '' }
  }
  return { name1: celebration.coupleInfo.husband.firstName, name2: celebration.coupleInfo.wife.firstName }
}
