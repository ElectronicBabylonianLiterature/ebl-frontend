export interface Newsletter {
  readonly date: Date
  readonly number: number
}

export interface NewsletterIssue extends Newsletter {
  readonly load: () => Promise<{ default: string }>
}

export const latestNewsletterPreview = `- The following collections and tablet groups have been added:
  - Louvre (Paris)
  - Royal Ontario Museum (Toronto)`

export const newsletters: readonly NewsletterIssue[] = [
  {
    number: 23,
    date: new Date(2026, 11, 17),
    load: () => import('about/ui/newsletter/023.md'),
  },
  {
    number: 22,
    date: new Date(2026, 4, 28),
    load: () => import('about/ui/newsletter/022.md'),
  },
  {
    number: 21,
    date: new Date(2026, 1, 10),
    load: () => import('about/ui/newsletter/021.md'),
  },
  {
    number: 20,
    date: new Date(2025, 8, 10),
    load: () => import('about/ui/newsletter/020.md'),
  },
  {
    number: 19,
    date: new Date(2025, 3, 4),
    load: () => import('about/ui/newsletter/019.md'),
  },
  {
    number: 18,
    date: new Date(2025, 0, 8),
    load: () => import('about/ui/newsletter/018.md'),
  },
  {
    number: 17,
    date: new Date(2024, 7, 7),
    load: () => import('about/ui/newsletter/017.md'),
  },
  {
    number: 16,
    date: new Date(2024, 4, 14),
    load: () => import('about/ui/newsletter/016.md'),
  },
  {
    number: 15,
    date: new Date(2024, 1, 4),
    load: () => import('about/ui/newsletter/015.md'),
  },
  {
    number: 14,
    date: new Date(2023, 10, 6),
    load: () => import('about/ui/newsletter/014.md'),
  },
  {
    number: 13,
    date: new Date(2023, 5, 21),
    load: () => import('about/ui/newsletter/013.md'),
  },
  {
    number: 12,
    date: new Date(2023, 1, 23),
    load: () => import('about/ui/newsletter/012.md'),
  },
  {
    number: 11,
    date: new Date(2022, 9, 28),
    load: () => import('about/ui/newsletter/011.md'),
  },
  {
    number: 10,
    date: new Date(2022, 9, 10),
    load: () => import('about/ui/newsletter/010.md'),
  },
  {
    number: 9,
    date: new Date(2022, 6, 25),
    load: () => import('about/ui/newsletter/009.md'),
  },
  {
    number: 8,
    date: new Date(2022, 5, 9),
    load: () => import('about/ui/newsletter/008.md'),
  },
  {
    number: 7,
    date: new Date(2022, 2, 1),
    load: () => import('about/ui/newsletter/007.md'),
  },
  {
    number: 6,
    date: new Date(2021, 9, 14),
    load: () => import('about/ui/newsletter/006.md'),
  },
  {
    number: 5,
    date: new Date(2021, 6, 9),
    load: () => import('about/ui/newsletter/005.md'),
  },
  {
    number: 4,
    date: new Date(2021, 5, 8),
    load: () => import('about/ui/newsletter/004.md'),
  },
  {
    number: 3,
    date: new Date(2021, 3, 7),
    load: () => import('about/ui/newsletter/003.md'),
  },
  {
    number: 2,
    date: new Date(2021, 1, 5),
    load: () => import('about/ui/newsletter/002.md'),
  },
  {
    number: 1,
    date: new Date(2020, 8, 28),
    load: () => import('about/ui/newsletter/001.md'),
  },
]
