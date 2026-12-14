import { describe,it,expect } from 'vitest';
import { reconcileReadingLibrary as reconcile } from '../readingReconcile.js';
const book={id:'a',title:'Fictício',currentPage:0,totalPages:200,notes:'local'};
describe('reading reconciliation',()=>{
 it('advances by matching ID and preserves metadata and input',()=>{
 const books=[book], tasks=[{book:{...book,currentPage:20}}];
 expect(reconcile(books,tasks)).toEqual([{...book,currentPage:20,progress:10}]);
 expect(book.currentPage).toBe(0);
 });
 it('never regresses or matches title alone',()=>{
 const books=[{...book,currentPage:30}];
 expect(reconcile(books,[{book:{...book,currentPage:20}},{book:{...book,id:'b',currentPage:100}}])).toBe(books);
 });
 it('rejects ambiguous IDs and incompatible page ranges',()=>{
 const books=[book];
 expect(reconcile(books,[{book:{...book,currentPage:201}},{book:{...book,totalPages:300,currentPage:40}}])).toBe(books);
 const duplicates=[book,{...book}];
 expect(reconcile(duplicates,[{book:{...book,currentPage:20}}])).toBe(duplicates);
 });
});
