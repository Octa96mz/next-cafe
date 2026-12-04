export function formatCurrency(cents:number){
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(cents / 100);
}

export function centsToInput(cents: number){
    return (cents / 100).toFixed(2);
}

export function getImagePath(imagePath: string){
    const cloudinaryBaseUrl = 'https://res.cloudinary.com'
    if(imagePath.startsWith(cloudinaryBaseUrl)){
        return imagePath;
    }else{
        return `/products/${imagePath}.jpg`;
    }
}