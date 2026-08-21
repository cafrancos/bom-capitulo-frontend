export type UserType = "Customer" | "Admin" ;

export interface User {
    email: string;
    password: string;
    type : UserType;
}