'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { format, parseISO, subDays } from 'date-fns'
import { Droplets, Leaf, LogOut } from 'lucide-react'
import {
  mealLogToEntry,
  recommendFiber,
  recommendWaterLiters,
  type UserProfile,
} from '@nutrition/core'
import { useNutritionStore } from '@/lib/store'
import { authService, databaseService } from '@/lib/services'
import { Logo } from '@/components/ui/Logo'
import Energy from '@/components/Energy'
import { tr } from 'date-fns/locale/tr'
import DashboardHeader from '@/components/DashboardHeader'
import NutritionOverview from '@/components/NutritionOverview'
import MealLogger from '@/components/MealLogger'
import MealHistory from '@/components/MealHistory'
import WeekInsights, { type WeekDay } from '@/components/WeekInsights'

export default function DashboardPage() {
  const router = useRouter()
  const { dailyProgress, initializeDay, setDailyTargets, setMeals, setFiberWaterTargets } =
    useNutritionStore()
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<UserProfile | null>(null)
  const [streak, setStreak] = useState(0)
  const [extra, setExtra] = useState({ fiber: 25, water: 2.5 })

  const [todayStr, setTodayStr] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [week, setWeek] = useState<WeekDay[]>([])
  const [weekError, setWeekError] = useState(false)
  const today = parseISO(todayStr)

  useEffect(() => {
    const refreshDate = () => setTodayStr(format(new Date(), 'yyyy-MM-dd'))
    const timer = window.setInterval(refreshDate, 30_000)
    window.addEventListener('focus', refreshDate)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refreshDate)
    }
  }, [])

  const bootstrap = useCallback(async () => {
    setLoading(true)
    try {
      const currentUser = await authService.getCurrentUser()
      if (!currentUser) {
        router.push('/auth/login')
        return
      }

      const profile = await authService.getUserProfile(currentUser.id)
      // Profil eksikse onboarding'e yönlendir
      if (!profile.age || !profile.height_cm || !profile.current_weight_kg) {
        router.push('/onboarding')
        return
      }
      setUser(profile)

      const dates = Array.from({ length: 7 }, (_, index) =>
        format(subDays(parseISO(todayStr), 6 - index), 'yyyy-MM-dd')
      )
      // Tarih aralığı, kayıtların kaydedildiği yerel takvim tarihine göre sorgulanır.
      const [plan, weekResult, streakCount] = await Promise.all([
        databaseService.getActiveNutritionPlan(currentUser.id),
        databaseService.getMealLogs(currentUser.id, dates[0], todayStr).catch(() => null),
        databaseService.getCurrentStreak(currentUser.id),
      ])
      const mealLogs =
        weekResult === null
          ? await databaseService.getMealLogs(currentUser.id, todayStr)
          : weekResult.filter((row) => row.date === todayStr)
      setWeekError(weekResult === null)
      setWeek(
        dates.map((date) => ({
          date,
          meals: (weekResult ?? []).filter((row) => row.date === date).map(mealLogToEntry),
        }))
      )

      initializeDay(todayStr)

      if (plan) {
        const targets = {
          calories: plan.daily_calories,
          protein: plan.protein_g,
          carbs: plan.carbs_g,
          fat: plan.fat_g,
        }
        setDailyTargets(targets)
        const fiber = plan.fiber_g ?? recommendFiber(targets.calories)
        const water = profile.current_weight_kg
          ? recommendWaterLiters(profile.current_weight_kg)
          : 2.5
        setExtra({ fiber, water })
        setFiberWaterTargets(fiber, water)
      }

      // Koşulsuz: DB'de öğün yoksa (ör. hepsi silinmişse) store da temizlensin.
      setMeals(mealLogs.map(mealLogToEntry))
      setStreak(streakCount)
    } catch {
      router.push('/auth/login')
    } finally {
      setLoading(false)
    }
  }, [router, todayStr, initializeDay, setDailyTargets, setMeals, setFiberWaterTargets])

  useEffect(() => {
    bootstrap()
  }, [bootstrap])

  const handleSignOut = async () => {
    try {
      await authService.signOut()
      router.push('/')
      router.refresh()
    } catch {
      /* yoksay */
    }
  }

  if (loading || !dailyProgress) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f6f7f2] text-[#17362b]">
      {/* Üst bar */}
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Logo />
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-neutral-500 sm:block">
              Merhaba,{' '}
              <span className="font-medium text-neutral-800">{user?.name || 'Kullanıcı'}</span>
            </span>
            <button onClick={handleSignOut} className="btn-ghost">
              <LogOut className="h-4 w-4" /> Çıkış
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight text-[#17362b]">Beslenme günlüğü</h1>
          <p className="mt-1 text-sm text-neutral-500">
            {format(today, 'd MMMM yyyy, EEEE', { locale: tr })}
            {streak > 0 && ' · ' + streak + ' günlük seri'}
          </p>
        </div>
        <Energy total={dailyProgress.consumed} target={dailyProgress.target} />
        <details className="mb-6">
          <summary className="cursor-pointer py-4 text-sm font-bold">Hedef ayrıntıları</summary>
          <DashboardHeader
            date={today}
            totalCalories={dailyProgress.consumed.calories}
            targetCalories={dailyProgress.target.calories}
            streak={streak}
          />

          <NutritionOverview consumed={dailyProgress.consumed} target={dailyProgress.target} />
        </details>
        {/* Su & Lif */}
        <div className="mb-8 grid grid-cols-2 gap-4">
          <div className="card flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-water/10 text-water">
              <Droplets className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-neutral-400">Su hedefi</p>
              <p className="font-semibold text-neutral-800">{extra.water} L / gün</p>
            </div>
          </div>
          <div className="card flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-fiber/10 text-fiber">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-neutral-400">Lif hedefi</p>
              <p className="font-semibold text-neutral-800">{extra.fiber} g / gün</p>
            </div>
          </div>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <MealLogger userMealCount={user?.meal_count || 3} />
          </div>
          <div className="lg:col-span-2">
            <MealHistory />
          </div>
        </div>
        {weekError ? (
          <div className="card p-5">
            <p className="text-sm text-neutral-600">Haftalık kayıtlar yüklenemedi.</p>
            <button type="button" className="btn-secondary mt-3" onClick={bootstrap}>
              Tekrar dene
            </button>
          </div>
        ) : (
          <WeekInsights
            days={week.map((day) =>
              day.date === todayStr ? { ...day, meals: dailyProgress.meals } : day
            )}
            target={dailyProgress.target}
          />
        )}
      </main>
    </div>
  )
}
