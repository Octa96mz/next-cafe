export function readProductForm(formData: FormData) {
    return {
        name: formData.get('name'),
        price: formData.get('price'),
        categoryId: formData.get('categoryId'),
        image: formData.get('image')
    }
}
