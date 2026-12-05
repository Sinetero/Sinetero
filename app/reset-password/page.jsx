import Header from '@/components/Header'
import Footer from '@/components/Footer'
import ResetPasswordForm from './_components/ResetPasswordForm'

export const metadata = {
  title: 'Reset Password | SINETERO',
  description: 'Choose a new password for your SINETERO account.',
}

export default async function ResetPasswordPage({ searchParams }) {
  const { token } = await searchParams

  return (
    <>
      <Header />
      <main className="relative min-h-[calc(100vh-66px)] md:min-h-[calc(100vh-76px)] pt-[86px] sm:pt-[94px] md:pt-[106px] flex items-center justify-center overflow-hidden bg-white">
        <div className="relative z-10 w-full max-w-[460px] mx-auto px-4 py-4 sm:py-6 md:py-8 flex items-center justify-center">
          <ResetPasswordForm token={token || ''} />
        </div>
      </main>
      <Footer />
    </>
  )
}
