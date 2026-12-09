package com.cadernodigital.service;

import com.cadernodigital.domain.entity.Product;
import com.cadernodigital.dto.admin.CustomerOrderItemInput;
import com.cadernodigital.dto.admin.ExtractedInvoiceItemResponse;
import com.cadernodigital.repository.ProductRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProductServiceTest {

    @Test
    @SuppressWarnings("unchecked")
    void upsertsExtractedItemsWithResellerPriceAndSkipsNullCode() {
        ProductRepository repository = mock(ProductRepository.class);
        when(repository.findByProductCodeIn(anyCollection())).thenReturn(List.of());

        ProductService service = new ProductService(repository);
        service.upsertFromExtractedItems(List.of(
                new ExtractedInvoiceItemResponse("2829", "TODODIA SAB BARRA", 1, null, new BigDecimal("12.29")),
                new ExtractedInvoiceItemResponse(null, "SEM CODIGO", 1, null, new BigDecimal("10.00"))
        ));

        ArgumentCaptor<List<Product>> captor = ArgumentCaptor.forClass(List.class);
        verify(repository).saveAll(captor.capture());
        List<Product> saved = captor.getValue();
        assertEquals(1, saved.size());
        assertEquals("2829", saved.get(0).getProductCode());
        assertEquals("TODODIA SAB BARRA", saved.get(0).getProductName());
        assertEquals(new BigDecimal("12.29"), saved.get(0).getResellerUnitPrice());
        assertNull(saved.get(0).getSaleUnitPrice());
    }

    @Test
    @SuppressWarnings("unchecked")
    void updatesExistingProductWithSalePriceOnOrderCreation() {
        Product existing = new Product();
        existing.setProductCode("2829");
        existing.setProductName("TODODIA SAB BARRA");
        existing.setResellerUnitPrice(new BigDecimal("12.29"));

        ProductRepository repository = mock(ProductRepository.class);
        when(repository.findByProductCodeIn(anyCollection())).thenReturn(List.of(existing));

        ProductService service = new ProductService(repository);
        service.upsertFromOrderItems(List.of(
                new CustomerOrderItemInput("2829", "TODODIA SAB BARRA MACADAMIA", 2, new BigDecimal("29.90"), null)
        ));

        ArgumentCaptor<List<Product>> captor = ArgumentCaptor.forClass(List.class);
        verify(repository).saveAll(captor.capture());
        Product updated = captor.getValue().get(0);
        assertEquals("TODODIA SAB BARRA MACADAMIA", updated.getProductName());
        assertEquals(new BigDecimal("12.29"), updated.getResellerUnitPrice());
        assertEquals(new BigDecimal("29.90"), updated.getSaleUnitPrice());
    }

    @Test
    void skipsRepositoryWhenAllItemsLackCode() {
        ProductRepository repository = mock(ProductRepository.class);
        ProductService service = new ProductService(repository);

        service.upsertFromExtractedItems(List.of(
                new ExtractedInvoiceItemResponse(" ", "PRODUTO SEM CODIGO", 1, null, new BigDecimal("5.00"))
        ));

        verify(repository, never()).saveAll(anyCollection());
    }
}
