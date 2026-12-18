import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'

import useAdminAuth from '../../hooks/useAdminAuth'
import useNoIndex from '../../hooks/useNoIndex'
import { errorMessage } from '../../services/adminApi'
import { LogoIcon } from '../../assets/icons/index'

interface RedirectState {
  from?: { pathname?: string }
}

const AdminLoginPage = () => {
  useNoIndex('Sign in — Admin')

  const { status, logIn } = useAdminAuth()
  const location = useLocation()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Someone already signed in has no business on the login screen; send them
  // wherever they were originally headed.
  if (status === 'authenticated') {
    const intended = (location.state as RedirectState | null)?.from?.pathname
    return <Navigate to={intended ?? '/admin'} replace />
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await logIn(username, password)
    } catch (caught) {
      setError(errorMessage(caught, 'Could not sign in.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className='hero-bg flex min-h-screen items-center justify-center px-4 py-12'>
      <div className='flex w-full max-w-sm flex-col gap-7'>
        <div className='flex flex-col gap-3.5'>
          <LogoIcon className='h-10 w-10' />
          <h1 className='text-heading text-3xl leading-tight'>Sign in to edit your portfolio</h1>
          <p className='text-muted-foreground'>
            Changes you save show on the site within a minute.
          </p>
        </div>

        <form onSubmit={handleSubmit} className='flex flex-col gap-5' noValidate>
          <div className='flex flex-col gap-2'>
            <label htmlFor='username' className='text-sm font-normal text-muted-foreground'>
              Username
            </label>
            <input
              id='username'
              name='username'
              type='text'
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              // Lets a password manager recognise and fill the pair.
              autoComplete='username'
              autoFocus
              required
              className='h-11 rounded-xl border border-primary/30 bg-background px-3 outline-none focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent'
            />
          </div>

          <div className='flex flex-col gap-2'>
            <label htmlFor='password' className='text-sm font-normal text-muted-foreground'>
              Password
            </label>
            <input
              id='password'
              name='password'
              type='password'
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete='current-password'
              required
              aria-describedby={error ? 'login-error' : undefined}
              className='h-11 rounded-xl border border-primary/30 bg-background px-3 outline-none focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent'
            />
          </div>

          {error && (
            // role=alert so the failure is announced, not just recoloured.
            <p id='login-error' role='alert' className='text-sm text-red-400'>
              {error}
            </p>
          )}

          <button
            type='submit'
            disabled={submitting || !username || !password}
            className='bg-brand h-12 cursor-pointer rounded-xl font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50'
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <Link
          to='/'
          className='w-fit text-sm text-muted-foreground underline hover:text-foreground'
        >
          Back to the site
        </Link>
      </div>
    </main>
  )
}

export default AdminLoginPage
