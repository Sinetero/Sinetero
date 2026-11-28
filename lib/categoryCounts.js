// Server-only helper. Deliberately outside actions/ so browsers cannot invoke it.
export async function syncCategoryProductCounts(supabase) {
  try {
    const { data: prods } = await supabase
      .from('products')
      .select('id, category_id, is_active')
      .eq('is_active', true)

    const { data: cats } = await supabase.from('categories').select('id, slug')

    if (!cats || cats.length === 0) return

    for (const cat of cats) {
      const matchCount = (prods || []).filter(
        (p) => p.category_id === cat.id || (cat.slug && p.category_id === cat.slug)
      ).length
      const countStr = `${matchCount} ${matchCount === 1 ? 'style' : 'styles'}`
      await supabase.from('categories').update({ count: countStr }).eq('id', cat.id)
    }
  } catch (err) {
    console.error('Error syncing category counts:', err)
  }
}
