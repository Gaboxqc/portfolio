import type { ComponentType, SVGProps } from 'react'

export type IconComponent = ComponentType<SVGProps<SVGSVGElement>>

export interface Translation {
  language_code: string
  title: string
  /** Absent on course and certification translations, which carry only a title. */
  description?: string
}

export interface Tag {
  id: number
  name: string
}

export interface Academy {
  id?: number
  name: string
  image_url?: string | null
}

export interface Category {
  id?: number
  name: string
}

export interface DifficultyLevel {
  id?: number
  name: string
}

export interface ProjectType {
  id?: number
  name: string
}

export interface FilterOption {
  id: number
  name: string
}

export interface Language {
  code: string
  name: string
}

/** Shared shape behind courses and certifications, which the API returns identically. */
export interface Credential {
  id: number
  year: number
  is_main: boolean
  url: string | null
  validation_serial?: string | null
  academy: Academy | null
  category: Category | null
  tags: Tag[]
  translations: Translation[]
}

export type Certification = Credential

export type Course = Credential

export interface Project {
  id: number
  year: number
  is_main: boolean
  /** Lower comes first in lists; ties fall back to id. */
  position: number
  image_url: string | null
  git_url: string | null
  deploy_url: string | null
  difficulty_level: DifficultyLevel | null
  project_type: ProjectType | null
  tags: Tag[]
  translations: Translation[]
}

/** One page of a list endpoint, with the unpaginated total from X-Total-Count. */
export interface Page<T> {
  items: T[]
  total: number
}

/** One ping of a project's live link, from the API's demo checks. */
export interface DemoCheck {
  checked_at: string
  ok: boolean
  /** Null when nothing answered at all (timeout, DNS, refused). */
  status_code: number | null
  response_ms: number | null
  error: string | null
}

/** A project's live link with its checks from the last day, oldest first. */
export interface DemoStatus {
  project_id: number
  url: string
  history: DemoCheck[]
}

export interface Note {
  id: number
  text: string
  done: boolean
  created_at: string
}
