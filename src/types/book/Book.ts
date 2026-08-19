export interface Book {
    id: number;
    title: string;
    category: string;
    year: number;
    author: string;
    publisher: string;
    edition: string;
    isbn: string;
    pageCount: number;
    synopsis: string;
    dimensions:{ 
        height: number; 
        width: number; 
        weight: number; 
        depth: number 
    };
    pricingGroup: number;
    barcode: string;
}