package com.cadernodigital.service;

import com.cadernodigital.domain.entity.Product;
import com.cadernodigital.dto.admin.CustomerOrderItemInput;
import com.cadernodigital.dto.admin.ExtractedInvoiceItemResponse;
import com.cadernodigital.dto.admin.ProductResponse;
import com.cadernodigital.dto.admin.UpdateProductRequest;
import com.cadernodigital.exception.BusinessException;
import com.cadernodigital.repository.ProductRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> findAll(String query) {
        List<Product> products = (query == null || query.isBlank())
                ? productRepository.findAllByOrderByProductNameAsc()
                : productRepository.searchByCodeOrName(query.trim());
        return products.stream().map(this::toDto).toList();
    }

    @Transactional
    public ProductResponse create(UpdateProductRequest request) {
        String code = normalizeCode(request.productCode());
        String name = normalizeName(request.productName());
        if (code == null || name == null) {
            throw new BusinessException("Código e nome do produto são obrigatórios", HttpStatus.BAD_REQUEST);
        }
        if (productRepository.findByProductCode(code).isPresent()) {
            throw new BusinessException("Já existe um produto com este código", HttpStatus.CONFLICT);
        }
        Product product = new Product();
        product.setProductCode(code);
        product.setProductName(name);
        product.setResellerUnitPrice(scaleOrNull(request.resellerUnitPrice()));
        product.setSaleUnitPrice(scaleOrNull(request.saleUnitPrice()));
        return toDto(productRepository.save(product));
    }

    @Transactional
    public ProductResponse update(Long id, UpdateProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new BusinessException("Produto não encontrado", HttpStatus.NOT_FOUND));

        String code = normalizeCode(request.productCode());
        String name = normalizeName(request.productName());
        if (code == null || name == null) {
            throw new BusinessException("Código e nome do produto são obrigatórios", HttpStatus.BAD_REQUEST);
        }

        productRepository.findByProductCode(code)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new BusinessException("Já existe outro produto com este código", HttpStatus.CONFLICT);
                });

        product.setProductCode(code);
        product.setProductName(name);
        product.setResellerUnitPrice(scaleOrNull(request.resellerUnitPrice()));
        product.setSaleUnitPrice(scaleOrNull(request.saleUnitPrice()));
        return toDto(productRepository.save(product));
    }

    @Transactional
    public void delete(Long id) {
        if (!productRepository.existsById(id)) {
            throw new BusinessException("Produto não encontrado", HttpStatus.NOT_FOUND);
        }
        productRepository.deleteById(id);
    }

    private BigDecimal scaleOrNull(BigDecimal value) {
        if (value == null || value.compareTo(BigDecimal.ZERO) <= 0) {
            return null;
        }
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    @Transactional
    public void upsertFromExtractedItems(List<ExtractedInvoiceItemResponse> items) {
        if (items == null || items.isEmpty()) return;

        Map<String, ProductUpsertData> byCode = new LinkedHashMap<>();
        for (ExtractedInvoiceItemResponse item : items) {
            String code = normalizeCode(item.productCode());
            String name = normalizeName(item.productName());
            if (code == null || name == null) continue;
            byCode.put(code, new ProductUpsertData(code, name, item.resellerUnitPrice(), item.unitPrice()));
        }
        upsertBatch(byCode);
    }

    @Transactional
    public void upsertFromOrderItems(List<CustomerOrderItemInput> items) {
        if (items == null || items.isEmpty()) return;

        Map<String, ProductUpsertData> byCode = new LinkedHashMap<>();
        for (CustomerOrderItemInput item : items) {
            String code = normalizeCode(item.productCode());
            String name = normalizeName(item.productName());
            if (code == null || name == null) continue;
            byCode.put(code, new ProductUpsertData(code, name, item.resellerUnitPrice(), item.unitPrice()));
        }
        upsertBatch(byCode);
    }

    private void upsertBatch(Map<String, ProductUpsertData> byCode) {
        if (byCode.isEmpty()) return;

        Map<String, Product> existing = productRepository.findByProductCodeIn(byCode.keySet()).stream()
                .collect(Collectors.toMap(Product::getProductCode, Function.identity()));

        List<Product> toSave = byCode.values().stream()
                .map(data -> {
                    Product product = existing.getOrDefault(data.code(), new Product());
                    product.setProductCode(data.code());
                    product.setProductName(data.name());
                    if (data.resellerUnitPrice() != null && data.resellerUnitPrice().compareTo(BigDecimal.ZERO) > 0) {
                        product.setResellerUnitPrice(data.resellerUnitPrice().setScale(2, RoundingMode.HALF_UP));
                    }
                    if (data.saleUnitPrice() != null && data.saleUnitPrice().compareTo(BigDecimal.ZERO) > 0) {
                        product.setSaleUnitPrice(data.saleUnitPrice().setScale(2, RoundingMode.HALF_UP));
                    }
                    return product;
                })
                .toList();

        productRepository.saveAll(toSave);
    }

    private String normalizeCode(String rawCode) {
        if (rawCode == null) return null;
        String trimmed = rawCode.trim();
        return trimmed.isEmpty() ? null : (trimmed.length() > 60 ? trimmed.substring(0, 60) : trimmed);
    }

    private String normalizeName(String rawName) {
        if (rawName == null) return null;
        String trimmed = rawName.trim();
        return trimmed.isEmpty() ? null : (trimmed.length() > 200 ? trimmed.substring(0, 200) : trimmed);
    }

    private ProductResponse toDto(Product product) {
        return new ProductResponse(
                product.getId(),
                product.getProductCode(),
                product.getProductName(),
                product.getResellerUnitPrice(),
                product.getSaleUnitPrice(),
                product.getUpdatedAt()
        );
    }

    private record ProductUpsertData(
            String code,
            String name,
            BigDecimal resellerUnitPrice,
            BigDecimal saleUnitPrice
    ) {}
}
