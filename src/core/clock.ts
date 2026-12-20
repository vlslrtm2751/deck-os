/**
 * 24시간제 HH:MM. 제목 옆에 들어가야 해서 초는 빼둔다.
 * 로캘에 따라 '오전/오후'가 붙지 않도록 직접 만든다.
 */
export const formatClock24 = (date: Date): string => {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}
